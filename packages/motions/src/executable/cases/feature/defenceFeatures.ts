import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanPlay,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanWeapon } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanStrike as Strike } from "../../../templates/activity/striking/AutoMovieMotionHumanStrike";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Every named defence answers a blow placed at its performer and keeps the blow off the
 * region it was aimed at: a hand, a forearm, an elbow or a shin is in its way, or the head
 * is gone from the line. One defence plays the author's own movement.
 *
 * The attacker `a` faces +Z and the defender `b` faces it, so the defender's left is -X.
 */
export function defenceFeatures(): readonly IMotionFeatureCase[] {
  return [
    defence({ kind: "cover", blow: jab, region: "chin", surface: "fistLeft" }, [
      // The back of each hand lies on its own cheek.
      ...(["Left", "Right"] as const).map((side): IMotionFeaturePromise => ({
        type: "meet", a: own(`handBack${side}`), b: own(`cheek${side}`), during: SET, within: 0.05,
      })),
    ]),
    defence({ kind: "parry", blow: jab, region: "chin", surface: "fistLeft", named: "chin" }, [
      // The palm of the side the fist comes to is a forearm before the chin.
      {
        type: "apart", a: { type: "socket", subject: "b", socket: "palmRight" }, b: own("chin"),
        per: { measures: ["forearm"], subject: "b" }, minimum: 0.8, maximum: 1.2, during: SET,
      },
    ]),
    defence({ kind: "highBlock", blow: hook, region: "templeRight", surface: "fistLeft" }, [
      {
        type: "past", point: { type: "socket", subject: "b", socket: "fistRight" }, of: own("templeRight"), along: UP,
        minimum: 0, during: SET,
      },
    ]),
    defence({ kind: "elbowBlock", blow: roundKick, region: "ribsLeft" }, [
      { type: "meet", a: own("elbowLeft"), b: own("ribsLeft"), during: SET, within: 0.06 },
    ]),
    defence({ kind: "check", blow: roundKick, region: "thighOuterLeft" }, [
      // The knee comes to the height of the hip over a folded shin.
      {
        type: "past", point: own("kneeLeft"), of: { type: "joint", subject: "b", bone: "leftUpperLeg" }, along: UP,
        per: { measures: ["thigh"], subject: "b" }, minimum: -0.2, during: SET,
      },
      { type: "bend", subject: "b", bone: "leftLowerLeg", axis: "flexion", during: SET, minimum: 80, maximum: 100 },
      { type: "height", subject: "b", bones: ["leftFoot"], during: SET, minimum: 0.1 },
    ]),
    // The head leaves the line sideways, down under it or back out of its reach.
    defence({ kind: "slip", blow: cross, region: "chin", surface: "fistRight" }, [goes(ACROSS, 1.2)]),
    defence({ kind: "roll", blow: hook, region: "jawRight", surface: "fistLeft" }, [goes({ x: 0, y: -1, z: 0 }, 1.8)]),
    defence({ kind: "sway", blow: jab, region: "chin", surface: "fistLeft" }, [goes({ x: 0, y: 0, z: 1 }, 1.2)]),
    defence({
      kind: "cover", blow: jab, region: "chin", name: "authored",
      play: Strike.defend({
        kind: "cover", against: AGAINST, movement: 0.15, hold: 0.25, recovery: 0.3,
        response: [AutoMovieMotionHumanWeapon.offer({ limb: "leftArm", start: "set", end: "release" })],
      }),
    }, []),
  ];
}

type Aim = { target: { type: "site"; entity: "b"; site: AutoMovieHumanoidRegion }; lead: "left"; outcome: { type: "stop" } };

const jab = (aim: Aim) => ({ play: Strike.jab(aim), distance: 0.9 });
const cross = (aim: Aim) => ({ play: Strike.cross(aim), distance: 0.9 });
const hook = (aim: Aim) => ({ play: Strike.leadHook(aim), distance: 0.75 });
const roundKick = (aim: Aim) => ({ play: Strike.roundKick(aim), distance: 1 });

/** One defence of `b` against one blow of `a`, both from the guard. */
function defence(props: {
  kind: IAutoMovieMotionHumanDefend.Kind;
  blow: (aim: Aim) => { play: IAutoMovieMotionHumanPlay; distance: number };

  /** The region the blow is aimed at. */
  region: AutoMovieHumanoidRegion;

  /** The fist that must not come to that region. */
  surface?: "fistLeft" | "fistRight";

  /** The region given to the defence, when its default is another. */
  named?: AutoMovieHumanoidRegion;
  name?: string;
  play?: IAutoMovieMotionHumanPlay;
}, promises: readonly IMotionFeaturePromise[]): IMotionFeatureCase {
  const blow = props.blow({ target: { type: "site", entity: "b", site: props.region }, lead: "left", outcome: { type: "stop" } });
  return {
    name: `strike-defend-${props.name ?? props.kind}`,
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: blow.distance }, yaw: 180 },
    ],
    get composition() {
      return AutoMovieMotionHumanChain.together([
        { chain: guarded("a"), playing: { id: "blow", location: here(), ...blow.play } },
        {
          chain: guarded("b"),
          playing: {
            id: "defend", location: here(),
            ...(props.play ?? Strike.defend({
              kind: props.kind, against: AGAINST, outcome: "inTime", ...(props.named === undefined ? {} : { region: props.named }),
            })),
          },
        },
      ]);
    },
    promises: [
      { type: "order", instants: [at("read"), at("set"), at("contact"), at("recovered")] },
      // The defence is in place before the blow arrives.
      ...(props.play === undefined ? [{ type: "order", instants: [at("set"), IMPACT] } satisfies IMotionFeaturePromise] : []),
      ...(props.surface === undefined ? [] : [{
        type: "apart", a: { type: "socket", subject: "a", socket: props.surface }, b: own(props.region),
        minimum: 0.03, during: { type: "between", from: at("read"), to: at("recovered") },
      } satisfies IMotionFeaturePromise]),
      ...promises,
    ],
  };
}

function guarded(subject: "a" | "b") {
  return AutoMovieMotionHumanChain.subject(subject).play({
    id: "guard", location: here(), ...Strike.fightingGuard({ lead: "left", hold: 0.2 }),
  });
}

/** The crown is this many head radii away along the line from where it was before the defence. */
function goes(along: IAutoMovieVector3, minimum: number): IMotionFeaturePromise {
  return {
    type: "travel", point: own("crown"), from: at("read"), to: at("set"), along,
    per: { measures: ["headRadius"], subject: "b" }, minimum,
  };
}

function own(region: AutoMovieHumanoidRegion): IMotionFeaturePoint {
  return { type: "region", subject: "b", region };
}

function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "b", event, action: "defend" };
}

const AGAINST = { performer: "a", action: "blow" } as const;
const IMPACT: IMotionFeatureCase.IEvent = { type: "event", subject: "a", event: "impact", action: "blow" };
const SET: IMotionFeatureCase.IAt = { type: "at", instants: [at("set")] };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Out to the defender's left, past the outside of the cross that comes to that side. */
const ACROSS: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
