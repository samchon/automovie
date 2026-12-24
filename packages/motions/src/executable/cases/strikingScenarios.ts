import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { here } from "../../internal/test/here";
import { AutoMovieMotionHumanGuard as Guard } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanWeapon as Weapon } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanReach as Reach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanStrike as Strike } from "../../templates/activity/striking/AutoMovieMotionHumanStrike";
import type { StrikingEventVerdicts } from "./StrikingEventVerdicts";
import { StrikingLimb } from "./StrikingLimb";
import type { StrikingVerdicts } from "./StrikingVerdicts";
import type { IMotionFeaturePromise } from "./feature/IMotionFeaturePromise";
import { strikeStage } from "./stage/strikeStage";

const LOCATION = here();

/**
 * The striking scenarios for two bodies: `a` at the origin facing +Z and `b` a
 * gap ahead, facing back.
 *
 * - `striking-jab-cover`: a cover asked to be in time meets the jab on the guard.
 * - `striking-observed-cover`: the same cover without a stated outcome. What the
 *   jab meets follows from how far the cover has come.
 * - `striking-varied-cover`: the same jab, aimed anew at a place about the chin.
 *   The cover still stops it wherever it lands.
 * - `striking-crosses`: both throw a rear straight at once.
 * - `striking-kicks`: an orthodox and a southpaw rear round kick at once.
 * - `striking-redirect`: a middle round kick turned into a high one while its
 *   knee still rises. The same cut after the chamber is refused.
 * - `striking-fooled`: a cover bitten on a feinted jab, then the real cross.
 * - `striking-check`: a low round kick met by the raised shin.
 * - `striking-knee`: a rear knee to the abdomen from the clinch's range.
 * - `striking-air`: a jab and a high round kick at nobody.
 */
export function strikingScenarios(
  a: IAutoMovieBodyMeasure,
  b: IAutoMovieBodyMeasure,
): Record<strikingScenarios.Family, () => strikingScenarios.IScenario> {
  // The fingertips touch before a punch, and the ankle before a kick that lands with the shin.
  const punching: number = touching(a, b, StrikingLimb.arm);
  const kicking: number = touching(a, b, StrikingLimb.leg);
  return {
    "striking-jab-cover": () => ({
      a: guarded("a", "left").play(straight("jab", "left", "left", "b")),
      // @todo The compiler lacks a reaction clock that meets a stated outcome
      // within the times the performer's skill allows. Until it stands the
      // declaration is refused and this case fails.
      b: guarded("b", "left").play(cover({ performer: "a", action: "jab" }, "inTime")),
      gap: punching,
      strikes: [{ performer: "a", action: "jab", bone: "leftHand", meets: ["guard"] }],
      defences: [{ performer: "b", action: "cover", against: { performer: "a", action: "jab" }, promised: "inTime" }],
    }),
    "striking-observed-cover": () => ({
      a: guarded("a", "left").play(straight("jab", "left", "left", "b")),
      b: guarded("b", "left").play(cover({ performer: "a", action: "jab" })),
      gap: punching,
      strikes: [{
        performer: "a", action: "jab", bone: "leftHand",
        meets: { inTime: ["guard"], late: ["guard", "head"], fail: ["guard", "head"] },
      }],
      defences: [{ performer: "b", action: "cover", against: { performer: "a", action: "jab" } }],
    }),
    "striking-varied-cover": () => ({
      a: guarded("a", "left").play(straight("jab", "left", "left", "b", { type: "stop" }, { x: 0, z: 0, variation: 1, skill: 0 })),
      b: guarded("b", "left").play(cover({ performer: "a", action: "jab" })),
      gap: punching,
      strikes: [{
        performer: "a", action: "jab", bone: "leftHand",
        meets: { inTime: ["guard"], late: ["guard", "head"], fail: ["guard", "head"] },
      }],
      defences: [{ performer: "b", action: "cover", against: { performer: "a", action: "jab" } }],
    }),
    "striking-crosses": () => ({
      a: guarded("a", "left").play(straight("cross", "right", "left", "b")),
      b: guarded("b", "left").play(straight("cross", "right", "left", "a")),
      gap: punching,
      strikes: (["a", "b"] as const).map((performer) => ({
        performer, action: "cross", bone: "rightHand", meets: ["guard", "head"],
      })),
    }),
    "striking-kicks": () => ({
      a: guarded("a", "left").play(round("kick", "right", "left", site("b", "ribsLeft"), { type: "stop" })),
      b: guarded("b", "right").play(round("kick", "left", "right", site("a", "ribsRight"), { type: "stop" })),
      gap: kicking,
      strikes: ([["a", "rightLowerLeg"], ["b", "leftLowerLeg"]] as const).map(([performer, bone]) => ({
        performer, action: "kick", bone, meets: ["trunk", "guard", "thigh", "shin"],
      })),
    }),
    "striking-redirect": () => ({
      a: redirected(0.15),
      b: guarded("b", "left", 3),
      gap: kicking,
      strikes: [{ performer: "a", action: "high", bone: "rightLowerLeg", meets: ["head", "guard"] }],
      late: redirected(0.35),
    }),
    "striking-fooled": () => ({
      a: guarded("a", "left")
        .play(straight("fake", "left", "left", "b", { type: "feint", share: 0.5 }))
        .play(straight("real", "right", "left", "b")),
      b: guarded("b", "left").play(cover({ performer: "a", action: "fake" })),
      gap: punching,
      strikes: [{ performer: "a", action: "real", bone: "rightHand", meets: ["head", "guard"] }],
      promises: [
        // The feint shows the fist and takes it back short of the face.
        {
          type: "apart", minimum: 0.05,
          a: { type: "socket", subject: "a", socket: "fistLeft" },
          b: { type: "region", subject: "b", region: "chin" },
          during: { type: "at", instants: [event("a", "fake", "impact")] },
        },
        // The defender answers the feint before the real blow is on its way in.
        { type: "order", instants: [event("a", "fake", "launch"), event("b", "cover", "read"), event("a", "real", "impact")] },
      ],
    }),
    "striking-check": () => ({
      a: guarded("a", "left").play(round("low", "right", "left", site("b", "thighOuterLeft"), { type: "stop" })),
      b: guarded("b", "left").play(check({ performer: "a", action: "low" })),
      gap: kicking,
      strikes: [{
        performer: "a", action: "low", bone: "rightLowerLeg",
        meets: { inTime: ["shin"], late: ["shin", "thigh"], fail: ["shin", "thigh"] },
      }],
      defences: [{ performer: "b", action: "check", against: { performer: "a", action: "low" } }],
      promises: [{
        type: "travel", measure: "height", minimum: 0.1,
        point: { type: "region", subject: "b", region: "kneeLeft" },
        from: event("b", "check", "read"), to: event("b", "check", "set"),
      }],
    }),
    "striking-knee": () => ({
      a: guarded("a", "left").play({
        ...Strike.knee({
          ...strikeStage.knee("right"), leg: "rear", lead: "left",
          target: site("b", "abdomen"), outcome: { type: "stop" },
        }),
        id: "knee", location: LOCATION,
      }),
      b: guarded("b", "left", 2),
      gap: StrikingLimb.knee(a) + b.chestDepth / 2,
      strikes: [{ performer: "a", action: "knee", bone: "rightLowerLeg", meets: ["trunk", "guard"] }],
    }),
    "striking-air": () => ({
      a: guarded("a", "left")
        .play({
          ...Strike.jab({
            ...strikeStage.straight("left"), lead: "left",
            target: Guard.opponent({ line: "high" }), outcome: { type: "extend" },
          }),
          id: "jab", location: LOCATION,
        })
        .play(round("kick", "right", "left", Guard.opponent({ line: "high" }), { type: "extend" })),
      gap: 0,
      strikes: [
        { performer: "a", action: "jab", bone: "leftHand", air: "left arm" },
        { performer: "a", action: "kick", bone: "rightLowerLeg", air: "right leg" },
      ],
    }),
  };
}

export namespace strikingScenarios {
  export const FAMILIES = [
    "striking-jab-cover",
    "striking-observed-cover",
    "striking-varied-cover",
    "striking-crosses",
    "striking-kicks",
    "striking-redirect",
    "striking-fooled",
    "striking-check",
    "striking-knee",
    "striking-air",
  ] as const;

  export type Family = (typeof FAMILIES)[number];

  /** One declared strike and what it promises at its impact. */
  export interface IStrike {
    performer: "a" | "b";
    action: string;

    /** The bone whose shape lands. */
    bone: AutoMovieHumanoidBone;

    /** The parts it may meet, by the outcome of the defence where one answers it. */
    meets?: readonly StrikingVerdicts.Class[] |
      Readonly<Record<StrikingEventVerdicts.Outcome, readonly StrikingVerdicts.Class[]>>;

    /** The limb a strike at nobody throws out in full. */
    air?: `${AutoMovieHumanSide} ${"arm" | "leg"}`;
  }

  export interface IDefence {
    performer: "a" | "b";
    action: string;
    against: { performer: "a" | "b"; action: string };

    /** The outcome the declaration asks for; the performer's own when absent. */
    promised?: StrikingEventVerdicts.Outcome;
  }

  export interface IScenario {
    a: AutoMovieMotionHumanChainCore;
    b?: AutoMovieMotionHumanChainCore;

    /** Metres between the two roots. */
    gap: number;
    strikes: readonly IStrike[];
    defences?: readonly IDefence[];

    /** Further outcomes of this scenario alone. */
    promises?: readonly Exclude<IMotionFeaturePromise, IMotionFeaturePromise.IRefuse>[];

    /** `a`'s track with a cut its rule does not allow. */
    late?: AutoMovieMotionHumanChainCore;
  }
}

/**
 * Metres between two people who may both strike: each touches the front of the other's chest
 * with the end of a stretched limb, so that a turn of the body or a short step drives it in.
 */
function touching(
  a: IAutoMovieBodyMeasure, b: IAutoMovieBodyMeasure, limb: (body: IAutoMovieBodyMeasure) => number,
): number {
  return Math.min(limb(a) + b.chestDepth / 2, limb(b) + a.chestDepth / 2);
}

type Outcome = Strike.IBlow["outcome"];
type Against = Strike.IDefend["against"];
type Play = AutoMovieMotionHumanChainCore.IProps;

function site(entity: "a" | "b", region: AutoMovieHumanoidRegion): IAutoMovieMotionFrameTarget {
  return { type: "site", entity, site: region };
}

function event(subject: "a" | "b", action: string, name: string) {
  return { type: "event", subject, action, event: name } as const;
}

function placed(id: string, play: IAutoMovieMotionHumanPlay): Play {
  return { ...play, id, location: LOCATION };
}

/** A performer who takes the guard and holds it for some seconds in all. */
function guarded(subject: "a" | "b", lead: AutoMovieHumanSide, seconds: number = 0.8): AutoMovieMotionHumanChainCore {
  const stance = strikeStage.guard(lead);
  return AutoMovieMotionHumanChain.subject(subject).play(placed("guard",
    Strike.guard({ ...stance, hold: seconds - stance.rearSeconds - stance.leadSeconds })));
}

/** A straight at the other's chin that stops on whatever it meets first. */
function straight(
  id: string, hand: AutoMovieHumanSide, lead: AutoMovieHumanSide, at: "a" | "b", outcome: Outcome = { type: "stop" }, aim?: Strike.IBlow["aim"],
): Play {
  return placed(id, Strike.punch({
    ...strikeStage.straight(hand), technique: "straight", hand: hand === lead ? "lead" : "rear", lead,
    target: site(at, "chin"), outcome, ...(aim === undefined ? {} : { aim }),
  }));
}

/** A round kick with the rear leg. */
function round(
  id: string, leg: AutoMovieHumanSide, lead: AutoMovieHumanSide, target: IAutoMovieMotionFrameTarget, outcome: Outcome,
): Play {
  return placed(id, Strike.kick({
    ...strikeStage.kick(leg), technique: "round", leg: leg === lead ? "lead" : "rear", lead, target, outcome,
  }));
}

/** A middle kick cut at a share of its length into a high one, allowed until it is chambered. */
function redirected(ratio: number): AutoMovieMotionHumanChainCore {
  const middle = round("middle", "right", "left", site("b", "ribsLeft"), { type: "stop" });
  return guarded("a", "left")
    .play({
      ...middle,
      binding: {
        ...middle.binding,
        interrupts: { any: [{ window: { start: 0, end: "chamber" }, kind: "inertialize", entry: 0, blend: 0.1 }] },
      },
      interruptedBy: { performer: "a", action: "high" },
    })
    .until({ type: "share", ratio })
    .play(round("high", "right", "left", site("b", "jawLeft"), { type: "stop" }));
}

const DEFENCE = { movement: 0.15, hold: 0.25, recovery: 0.3 } as const;

/** Both forearms come up before the face, each stopping what it meets. */
function cover(against: Against, outcome?: StrikingEventVerdicts.Outcome): Play {
  function arm(side: AutoMovieHumanSide): Parameters<typeof Reach.both<string>>[0]["left"] {
    const s = side === "left" ? 1 : -1;
    return {
      side, shape: "fist", start: "read", back: "recovered",
      elbow: { type: "pole", target: strikeStage.mark(s * 0.09, 0.68, 0.17) },
      stages: [{
        type: "goal", start: "set", end: "release",
        goal: {
          effector: { type: "hand", side, surface: "fist" },
          target: strikeStage.mark(s * 0.035, 0.9, 0.13), align: "frame", track: "live",
        },
      }],
    };
  }
  return placed("cover", Strike.defend({
    ...DEFENCE, kind: "cover", against,
    ...(outcome === undefined ? {} : { outcome }),
    response: [Reach.both<string>({ left: arm("left"), right: arm("right") }), offer("leftArm"), offer("rightArm")],
  }));
}

/** The left knee comes up to the hip with the shin hanging under it, into the kick. */
function check(against: Against): Play {
  return placed("check", Strike.defend({
    ...DEFENCE, kind: "check", against,
    response: [
      Reach.leg<string>({
        side: "left", start: "read", back: "recovered", fold: 90,
        stages: [{
          type: "goal", start: "set", end: "release",
          goal: {
            effector: { type: "knee", side: "left" }, target: strikeStage.mark(0.11, 0.53, 0.2),
          },
        }],
      }),
      offer("leftLeg"),
    ],
  }));
}

function offer(limb: Parameters<typeof Weapon.offer>[0]["limb"]): IAutoMovieMotionHumanOperand {
  return Weapon.offer({ limb, start: "set", end: "release" });
}
