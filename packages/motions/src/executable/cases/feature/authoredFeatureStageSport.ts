import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { AutoMovieMotionHumanCourt } from "../../../templates/activity/sport/AutoMovieMotionHumanCourt";
import type { AutoMovieMotionHumanThrowing } from "../../../templates/activity/sport/AutoMovieMotionHumanThrowing";
import type { catchFeatures } from "./catchFeatures";
import type { listMotionFeatureFamilies } from "./listMotionFeatureFamilies";

const LOCATION = here();

const SHOULDERS: IAutoMovieMotionFrameTarget = {
  type: "between",
  a: { type: "place", name: "shoulder", side: "left" },
  b: { type: "place", name: "shoulder", side: "right" },
  axes: "root",
};

function armLengths(share: number): IAutoMovieMotionFrameTargetProportional.IDistance {
  return { shares: { upperArm: share, forearm: share } };
}

/**
 * A place from the middle of the shoulders in arm lengths, outward on either
 * side, and the attitude of the hand there. The hand's frame, +Y out of the palm
 * and +Z along the fingers, starts in the shoulders' axes, takes `yaw` and then
 * `pitch` in degrees, and then points as `facing` says.
 */
interface ICourtKeySpec
  extends Pick<IAutoMovieMotionFrameTargetProportional, "yaw" | "pitch" | "facing"> {
  readonly offset: readonly [number, number, number];
}

/** The guide hand's palm on the side of the ball, twenty degrees round to the front, fingers up. */
const GUIDE_PALM: Readonly<Record<AutoMovieHumanSide, Omit<ICourtKeySpec, "offset">>> = {
  left: { yaw: 20, facing: { y: { x: -1, y: 0, z: 0 }, z: { x: 0, y: 1, z: 0 } } },
  right: { yaw: -20, facing: { y: { x: 1, y: 0, z: 0 }, z: { x: 0, y: 1, z: 0 } } },
};

/** The shooting palm under the ball, tipped forward by `degrees` with the fingers toward the shooter. */
function shootPalm(degrees: number): Omit<ICourtKeySpec, "offset"> {
  return { yaw: 180, pitch: -degrees };
}

/** An open palm with the fingers raised by `degrees`, turned `inward` across for each one up. */
function stancePalm(
  side: AutoMovieHumanSide,
  degrees: number,
  inward: number,
): Omit<ICourtKeySpec, "offset"> {
  return {
    pitch: -degrees,
    facing: { y: { x: side === "left" ? -inward : inward, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } },
  };
}

function courtKey(
  side: AutoMovieHumanSide,
  key: ICourtKeySpec,
  outward: IAutoMovieMotionFrameTargetProportional.IDistance,
): IAutoMovieMotionFrameTarget {
  const sign: 1 | -1 = side === "left" ? 1 : -1;
  const { yaw, pitch, facing } = key;
  const placed: IAutoMovieMotionFrameTargetProportional = {
    type: "proportional",
    of: SHOULDERS,
    x: { ...armLengths(sign * key.offset[0]), ...outward },
    y: armLengths(key.offset[1]),
    z: armLengths(key.offset[2]),
    ...(yaw === undefined ? {} : { yaw }),
    ...(pitch === undefined ? {} : { pitch }),
  };
  return facing === undefined ? placed : { type: "proportional", of: placed, facing };
}

function courtBallHand(
  side: AutoMovieHumanSide,
  key: ICourtKeySpec,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side },
    target: {
      type: "proportional",
      of: courtKey(side, key, {}),
      y: { radii: { ball: -1 } },
    },
    track: "live",
  };
}

function courtOpenHand(
  side: AutoMovieHumanSide,
  key: ICourtKeySpec,
  radius?: "ball" | number,
): IAutoMovieMotionHumanEffectorGoal {
  const outward: 1 | -1 = side === "left" ? 1 : -1;
  return {
    effector: { type: "hand", side },
    target: courtKey(
      side,
      key,
      radius === undefined
        ? {}
        : radius === "ball"
          ? { radii: { ball: outward } }
          : { metres: outward * radius },
    ),
    track: "live",
  };
}

function shotArm(
  side: AutoMovieHumanSide,
  keys: Readonly<Record<"gather" | "lift" | "release" | "follow", ICourtKeySpec>>,
  held: boolean,
): AutoMovieMotionHumanCourt.IShotArm {
  const step = (key: ICourtKeySpec): IAutoMovieMotionHumanEffectorGoal =>
    held ? courtBallHand(side, key) : courtOpenHand(side, key, "ball");
  return {
    gather: step(keys.gather),
    lift: step(keys.lift),
    release: step(keys.release),
    follow: courtOpenHand(side, keys.follow, "ball"),
  };
}

function throwSwing(
  wrist: IAutoMovieVector3,
  deliver: number,
  angle: number,
): Omit<AutoMovieMotionHumanThrowing.IStyledThrow, "side" | "ball" | "target"> {
  return {
    angle,
    recover: 0.4,
    approach: [{ name: "deliver", length: deliver, fixed: true, event: false }],
    swing: {
      start: "start",
      end: "end",
      follow: { metres: 0.2 },
      point: {
        type: "proportional",
        of: SHOULDERS,
        axes: "heading",
        x: armLengths(-wrist.x),
        y: armLengths(wrist.y),
        z: armLengths(wrist.z),
      },
    },
  };
}

/**
 * Authored court, catch, throw and sport stage inputs for the
 * feature case suite, drawn from the gallery scenes and study tables.
 */
export function authoredFeatureStageSport(): Pick<
  listMotionFeatureFamilies.IStaging,
  "catch" | "throw" | "court" | "sport"
> {
  const chestPassStage: catchFeatures.IStage = {
    pass: {
      prepare: 0.37,
      attack: 0.24,
      follow: 0.22,
      hold: 0.85,
      relax: 0.34,
      depth: 0.025,
      pitch: 6,
      marks: {
        ready: { x: 0, y: -0.2, z: 0.31 },
        stroke: { x: 0, y: -0.25, z: 0.76 },
        strokeEnd: { x: 0.06, y: -0.25, z: 0.84 },
      },
    },
    give: 0.55,
  };
  const jumpShotShoot: Readonly<Record<"gather" | "lift" | "release" | "follow", ICourtKeySpec>> = {
    gather: { offset: [0.04, -0.18, 0.34], ...shootPalm(45) },
    lift: { offset: [0.08, 0.28, 0.34], ...shootPalm(45) },
    release: { offset: [0.1, 0.62, 0.36], ...shootPalm(70) },
    follow: { offset: [0.1, 0.66, 0.4], ...shootPalm(125) },
  };
  const jumpShotGuide = (
    side: AutoMovieHumanSide,
  ): Readonly<Record<"gather" | "lift" | "release" | "follow", ICourtKeySpec>> => ({
    gather: { offset: [-0.04, -0.16, 0.34], ...GUIDE_PALM[side] },
    lift: { offset: [-0.08, 0.28, 0.34], ...GUIDE_PALM[side] },
    release: { offset: [0.04, 0.44, 0.34], ...GUIDE_PALM[side] },
    follow: { offset: [0.08, 0.42, 0.32], ...GUIDE_PALM[side] },
  });
  const layupFinish: Readonly<Record<"gather" | "lift" | "release" | "follow", ICourtKeySpec>> = {
    gather: { offset: [0.08, -0.22, 0.34], ...shootPalm(45) },
    lift: { offset: [0.12, 0.24, 0.34], ...shootPalm(60) },
    release: { offset: [0.12, 0.72, 0.32], ...shootPalm(60) },
    follow: { offset: [0.12, 0.74, 0.36], ...shootPalm(80) },
  };
  const layupGuide = (
    side: AutoMovieHumanSide,
  ): Readonly<Record<"gather" | "lift" | "release" | "follow", ICourtKeySpec>> => ({
    gather: { offset: [-0.08, -0.2, 0.34], ...GUIDE_PALM[side] },
    lift: { offset: [0.06, 0.18, 0.32], ...GUIDE_PALM[side] },
    release: { offset: [0.22, 0.12, 0.24], ...GUIDE_PALM[side] },
    follow: { offset: [0.24, 0.06, 0.22], ...GUIDE_PALM[side] },
  });
  const identity = { x: 0, y: 0, z: 0, w: 1 } as const;
  const hammerHeel: IAutoMovieMotionFrameTarget = {
    type: "proportional",
    of: { type: "site", site: "heelLeft" },
    axes: "heading",
    yaw: -65,
  };
  const hammerBallPivot: IAutoMovieMotionFrameTarget = {
    type: "turn",
    degrees: -156,
    from: { type: "site", site: "heelLeft" },
    to: {
      type: "offset",
      of: { type: "site", site: "heelLeft" },
      axes: "world",
      transform: { position: { x: 0, y: 1, z: 0 }, rotation: identity },
    },
    of: { type: "site", site: "ballLeft" },
  };
  const hammerBall: IAutoMovieMotionFrameTarget = {
    type: "proportional",
    of: hammerBallPivot,
    axes: "world",
    yaw: -242,
  };
  const hammerNextHeel: IAutoMovieMotionFrameTarget = {
    type: "turn",
    degrees: -204,
    from: hammerBallPivot,
    to: {
      type: "offset",
      of: hammerBallPivot,
      axes: "world",
      transform: { position: { x: 0, y: 1, z: 0 }, rotation: identity },
    },
    of: { type: "site", site: "heelLeft" },
  };
  const hammerPlant: IAutoMovieMotionFrameTarget = {
    type: "proportional",
    of: hammerNextHeel,
    // The mark is laid out in the thrower's entry axes. The heel's frame has
    // already turned past a half turn, so its heading would mirror the offset.
    axes: "world",
    x: { shares: { hipHalfWidth: -2 } },
    z: { shares: { footLength: 0.55 } },
    yaw: -360,
  };

  return {
    catch: { one: chestPassStage, paired: chestPassStage },
    throw: {
      styles: {
        overarm: throwSwing({ x: 0.41, y: 0.25, z: 0.44 }, 0.65, 20),
        underarm: throwSwing({ x: 0.27, y: -0.68, z: 0.36 }, 0.6, 40),
        toss: throwSwing({ x: 0.23, y: -0.39, z: 0.42 }, 0.5, 50),
      },
      overarm: throwSwing({ x: 0.41, y: 0.25, z: 0.44 }, 0.65, 20),
      windmill: {
        ...throwSwing({ x: 0.27, y: -0.68, z: 0.36 }, 0.6, 20),
        approach: [
          { name: "stride", length: 0.45, fixed: true, event: false },
          { name: "plant", length: 0.12, fixed: true },
        ],
        stride: 0.65,
      },
      stride: {
        swing: throwSwing({ x: 0.41, y: 0.25, z: 0.44 }, 0.65, 20).swing,
        strideSeconds: 0.45,
        plantSeconds: 0.15,
        recover: 0.4,
      },
      paired: chestPassStage,
      unplacedGive: 0.55,
    },
    court: {
      jumpShot: {
        launch: { type: "course", apex: 0.34 },
        depth: 58,
        load: 0.15,
        gather: 0.19,
        recover: 0.34,
        flightDuration: 0.85,
        air: [0.45, 0.25, 0.3],
        hands: {
          left: { held: shotArm("left", jumpShotShoot, true), open: shotArm("left", jumpShotGuide("left"), false) },
          right: { held: shotArm("right", jumpShotShoot, true), open: shotArm("right", jumpShotGuide("right"), false) },
        },
      },
      layup: {
        launch: { type: "course", apex: 0.34 },
        depth: 48,
        load: 0.14,
        gather: 0.18,
        recover: 0.34,
        flightDuration: 0.65,
        air: [0.45, 0.25, 0.3],
        feet: "left",
        hands: {
          left: { held: shotArm("left", layupFinish, true), open: shotArm("left", layupGuide("left"), false) },
          right: { held: shotArm("right", layupFinish, true), open: shotArm("right", layupGuide("right"), false) },
        },
      },
      rebound: {
        launch: { type: "course", apex: 0.34 },
        depth: 58,
        load: 0.15,
        gather: 0.19,
        recover: 0.34,
        grab: 0.48,
        arms: {
          left: {
            grab: courtOpenHand("left", { offset: [0.04, 0.68, 0.26], ...GUIDE_PALM.left }, 0.12),
            secure: courtOpenHand("left", { offset: [0.02, -0.08, 0.32], ...GUIDE_PALM.left }, 0.12),
          },
          right: {
            grab: courtOpenHand("right", { offset: [0.04, 0.68, 0.26], ...GUIDE_PALM.right }, 0.12),
            secure: courtOpenHand("right", { offset: [0.02, -0.08, 0.32], ...GUIDE_PALM.right }, 0.12),
          },
        },
      },
      contest: {
        prepare: 0.34,
        attack: 0.55,
        follow: 0.22,
        hold: 0.24,
        relax: 0.34,
        depth: 0.05,
        pitch: 7,
        elbow: { x: 0.35, y: -0.25, z: 0.15 },
        ready: { x: 0.1, y: 0.34, z: 0.175 },
        raised: { x: 0.1, y: 0.73, z: 0.21 },
      },
      boxOut: {
        set: 0.35,
        relax: 0.35,
        depth: 0.12,
        pitch: 18,
        hands: {
          left: courtOpenHand("left", { offset: [0.44, -0.02, 0.3], ...stancePalm("left", 50, 1.4) }),
          right: courtOpenHand("right", { offset: [0.44, -0.02, 0.3], ...stancePalm("right", 50, 1.4) }),
        },
      },
      ready: {
        set: 0.3,
        depth: 0.08,
        pitch: 12,
        hands: {
          left: courtOpenHand("left", { offset: [0.3, -0.22, 0.44], ...stancePalm("left", 25, 1.7) }),
          right: courtOpenHand("right", { offset: [0.3, -0.22, 0.44], ...stancePalm("right", 25, 1.7) }),
        },
      },
      guard: {
        bias: 0,
        reactionLag: 0.18,
        gait: { froude: 0.08 },
        armSwing: 0.5,
        guarding: 2.2,
        contest: 0.4,
      },
      steps: { lead: "right", length: 0.6, period: 0.55, swing: 0.4, lift: 0.06 },
    },
    sport: {
      hammer: {
        heel: hammerHeel,
        ball: hammerBall,
        plant: hammerPlant,
      },
      sprint: {
        line: { type: "root" },
        frontStep: 0.4,
        rearStep: 0.4,
        raise: 0.5,
        reaction: 0.15,
        rearOff: 0.18,
        marks: { trunk: { pitch: 60 } },
        set: { trunk: { pitch: 40 } },
        exit: { trunk: { pitch: 35 } },
        landmarks: {
          frontHip: [{ bone: "leftUpperLeg" }],
          frontKnee: [{ bone: "leftLowerLeg" }],
          frontAnkle: [{ bone: "leftFoot" }],
          frontShoulder: [{ bone: "leftUpperArm" }],
          rearHip: [{ bone: "rightUpperLeg" }],
          rearKnee: [{ bone: "rightLowerLeg" }],
          rearAnkle: [{ bone: "rightFoot" }],
        },
      },
      catcherCrouch: { throwing: "right", set: 0.6 },
      groundBall: { throwing: "right", set: 0.6, diameter: 0.074 },
      bench: {
        location: LOCATION,
        kind: "flat",
        height: 0.44,
        length: 1.25,
        mass: 30,
        pad: 0.05,
        leg: 0.03,
        inset: 0.15,
        seat: 0.3,
        seed: 1,
      },
      vault: {
        palmDepth: 0.5,
        footDepth: 0.5,
        spread: 0.75,
        clearance: 1.2,
        landing: "entered",
        timing: { planting: 1, palmBearing: 1, stepBearing: 1, throughLanded: 1, recovery: 1 },
      },
    },
  };
}
