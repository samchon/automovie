import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanMartialArt } from "../../../templates/activity/sport/AutoMovieMotionHumanMartialArt";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A martial art from quiet standing: the horse stance holds two shoulder widths
 * apart with both knees bent, four straight punches follow each other from it
 * with the other fist drawn back, and a slow push ends with both palms ahead.
 */
export function martialArtFeatures(): readonly IMotionFeatureCase[] {
  return [horseStance(), chokuZuki(), taiChiPush()];
}

function horseStance(): IMotionFeatureCase {
  return form("martial-horse-stance", { ...WIDE, kind: "horseStance", hold: 0.8, hands: "fist" }, [
    { type: "order", instants: [at("ready"), at("relax")] },
    ...wide(),
  ]);
}

/** Right, left, right, left. */
function chokuZuki(): IMotionFeatureCase {
  const punches = PUNCHES.map((side, i) => ({
    side, from: at(i === 0 ? "ready" : `draw${i}`), out: at(`stroke${i + 1}`),
  }));
  return form("martial-choku-zuki", {
    ...WIDE,
    kind: "chokuZuki", count: PUNCHES.length, extend: 0.28, pause: 0.15,
    left: { posture: { joints: {
      leftUpperArm: { flexion: 85 }, leftLowerArm: { flexion: 5 },
      rightUpperArm: { flexion: -15 }, rightLowerArm: { flexion: 95 },
    } } },
    right: { posture: { joints: {
      rightUpperArm: { flexion: 85 }, rightLowerArm: { flexion: 5 },
      leftUpperArm: { flexion: -15 }, leftLowerArm: { flexion: 95 },
    } } },
  }, [
    { type: "order", instants: punches.flatMap(({ from, out }) => [from, out]) },
    ...wide(),
    ...punches.flatMap(({ side, from, out }): readonly IMotionFeaturePromise[] => {
      const other = side === "left" ? "right" : "left";
      const met: IMotionFeatureCase.IAt = { type: "at", instants: [out] };
      return [
        {
          // The arm is out by at least 0.85 of its length, straight ahead of its shoulder.
          type: "past", point: fist(side), of: shoulder(side), along: AHEAD,
          per: { measures: ["upperArm", "forearm"] }, minimum: 0.85, during: met,
        },
        // The other fist is drawn back to the side, below its shoulder and behind the punch.
        { type: "past", point: shoulder(other), of: fist(other), along: UP, minimum: 0, during: met },
        {
          type: "past", point: fist(side), of: fist(other), along: AHEAD,
          per: { measures: ["upperArm", "forearm"] }, minimum: 0.6, during: met,
        },
        // A punch takes at most 0.4 s: VencesBrito et al. (2011), cited by `IAutoMovieMotionHumanMartialArt`.
        { type: "last", from, to: out, maximum: 0.4 },
      ];
    }),
    // Each fist goes out and comes back twice.
    ...(["left", "right"] as const).map((side): IMotionFeaturePromise => ({
      type: "swings", point: fist(side), along: AHEAD, count: 2, least: 0.2,
      during: { type: "between", from: at("ready"), to: { type: "film", bound: "end" } },
    })),
  ]);
}

function taiChiPush(): IMotionFeatureCase {
  return form("martial-tai-chi-push", {
    ...WIDE,
    // A bow stance: the lead foot goes ahead as far as it goes out.
    target: stepped({ shoulderHalfWidth: 2 }, { thigh: 1 }),
    kind: "taiChiPush", push: 1.4, draw: 1.4,
    extended: { posture: { joints: {
      leftUpperArm: { flexion: 75 }, leftLowerArm: { flexion: 20 },
      rightUpperArm: { flexion: 75 }, rightLowerArm: { flexion: 20 },
    } } },
  }, [
    { type: "order", instants: [at("ready"), at("stroke"), at("relax")] },
    ...(["left", "right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => {
      const palm: IMotionFeaturePoint = { type: "socket", socket: side === "left" ? "palmLeft" : "palmRight" };
      return [
        {
          type: "past", point: palm, of: shoulder(side), along: AHEAD,
          per: { measures: ["upperArm", "forearm"] }, minimum: 0.6, during: { type: "at", instants: [at("stroke")] },
        },
        // Slow all the way, and nowhere faster than half a metre a second.
        { type: "fastest", point: palm, during: FILM, maximum: 0.5 },
      ];
    }),
  ]);
}

function form(
  name: string, props: AutoMovieMotionHumanMartialArt.IForm, promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "martialArt", location: here(), ...AutoMovieMotionHumanMartialArt.martialArt(props),
    }),
    promises: [...promises, { type: "end", base: "standing" }],
  };
}

/** The feet hold two shoulder widths apart and both knees stay bent, below the 165 degrees inside of a straight leg. */
function wide(): readonly IMotionFeaturePromise[] {
  const during: IMotionFeatureCase.IBetween = { type: "between", from: at("ready"), to: at("relax") };
  return [
    {
      type: "apart", a: { type: "socket", socket: "soleLeft" }, b: { type: "socket", socket: "soleRight" }, on: "floor",
      per: { measures: ["shoulderHalfWidth"] }, minimum: 3.9, maximum: 4.1, during,
    },
    ...(["leftLowerLeg", "rightLowerLeg"] as const).map((bone): IMotionFeaturePromise => ({
      type: "bend", bone, axis: "flexion", during, minimum: 15,
    })),
  ];
}

function fist(side: AutoMovieHumanSide): IMotionFeaturePoint {
  return { type: "socket", socket: side === "left" ? "fistLeft" : "fistRight" };
}

function shoulder(side: AutoMovieHumanSide): IMotionFeaturePoint {
  return { type: "joint", bone: side === "left" ? "leftUpperArm" : "rightUpperArm" };
}

/** An event of the form. */
function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "martialArt" };
}

/** The left sole's place from the right one, in lengths of the performer. */
type Shares = NonNullable<IAutoMovieMotionFrameTargetProportional.ILength["shares"]>;

function stepped(out: Shares, ahead: Shares): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional", of: { type: "site", site: "soleRight" }, axes: "heading",
    x: { shares: out }, z: { shares: ahead },
  };
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const FILM: IMotionFeatureCase.IBetween = {
  type: "between", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" },
};

const PUNCHES: readonly AutoMovieHumanSide[] = ["right", "left", "right", "left"];

/** Two shoulder widths apart over bent knees: the angles and seconds are choices of the cases. */
const WIDE: AutoMovieMotionHumanMartialArt.IStep = {
  lead: "left",
  target: stepped({ shoulderHalfWidth: 4 }, {}),
  lift: 0.05,
  shift: 0.25,
  enter: 0.4,
  ready: { posture: { joints: {
    leftUpperLeg: { flexion: 35, abduction: 20 }, rightUpperLeg: { flexion: 35, abduction: 20 },
    leftLowerLeg: { flexion: 45 }, rightLowerLeg: { flexion: 45 },
  } } },
  exit: 0.4,
  settle: 0.25,
};
