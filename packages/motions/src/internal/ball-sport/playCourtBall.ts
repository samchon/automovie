import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BASKETBALL_SHOULDER_FRAME } from "../court-basketball/BASKETBALL_SHOULDER_FRAME";
import { playCourtRelease } from "../court-basketball/playCourtRelease";
import type { performLayered } from "../layered-action/performLayered";
import { floorPoint } from "../locomotion/floorPoint";
import { armLengths } from "../throwing/releaseWrist";

/** The releases stated here. */
export type CourtBallKind =
  | "dribbleRelease"
  | "bouncePass"
  | "setShot"
  | "handballThrow";

/** A release's data: shares of stature, degrees and provisional seconds. */
interface ICourtBall {
  /** The hips' drop. */
  depth: number;

  /** The trunk's forward lean. */
  lean: number;

  /** Seconds to the ready position. */
  prepare: number;

  /** Seconds from there to the release. */
  attack: number;

  /** Seconds of flight to the target; 0 for a push that comes back. */
  flight: number;

  /** One hand throws it; both do when absent. */
  single?: true;

  /** The body rises with the release. */
  rises?: true;

  /** Where the palm is at the ready position, the release and the follow-through. */
  places: Readonly<Record<"ready" | "stroke" | "strokeEnd", IPalm>>;
}

/**
 * A palm before the shoulders: arm lengths outward, up and ahead of the point
 * between them, `x` from the shoulder, or from the ball's side for two hands.
 */
interface IPalm {
  /** Its place. */
  at: readonly [number, number, number];

  /** Its normal, outward on its own side, up and ahead. */
  normal: readonly [number, number, number];
}

/**
 * The releases. The handball throw's shoulder and trunk timing follow Wagner et
 * al. (2011, J Sports Sci Med 10:73-80); every place is provisional.
 */
const RELEASES: Readonly<Record<CourtBallKind, ICourtBall>> = {
  dribbleRelease: {
    depth: 0.04,
    lean: 14,
    prepare: 0.36,
    attack: 0.21,
    flight: 0,
    single: true,
    places: {
      ready: { at: [0.09, -0.39, 0.27], normal: [0, -1, 0] },
      stroke: { at: [0.09, -0.73, 0.27], normal: [0, -1, 0] },
      strokeEnd: { at: [0.09, -0.73, 0.27], normal: [0, -1, 0] },
    },
  },
  bouncePass: {
    depth: 0.04,
    lean: 11,
    prepare: 0.39,
    attack: 0.25,
    flight: 0.28,
    places: {
      ready: { at: [0, -0.2, 0.31], normal: [-1, 0, 0] },
      stroke: { at: [0, -0.47, 0.76], normal: [-1, -0.4, 1] },
      strokeEnd: { at: [0.06, -0.47, 0.84], normal: [-1, -0.4, 1] },
    },
  },
  setShot: {
    depth: 0.06,
    lean: 6,
    prepare: 0.45,
    attack: 0.35,
    flight: 0.88,
    rises: true,
    places: {
      ready: { at: [0, 0.18, 0.34], normal: [-1, 0, 0] },
      stroke: { at: [0, 0.85, 0.42], normal: [0, 1, 0.4] },
      strokeEnd: { at: [0, 0.85, 0.42], normal: [0, 1, 0.4] },
    },
  },
  handballThrow: {
    depth: 0.035,
    lean: 12,
    prepare: 0.48,
    attack: 0.22,
    flight: 0.33,
    single: true,
    rises: true,
    places: {
      ready: { at: [0.37, 0.4, -0.2], normal: [0, 0, 1] },
      stroke: { at: [0.18, 0.6, 0.51], normal: [0, 0, 1] },
      strokeEnd: { at: [0.18, 0.24, 0.66], normal: [0, 0, 1] },
    },
  },
};

/** Push, pass, shoot or throw the held ball. */
export function playCourtBall(
  context: IAutoMovieMotionHumanActionContext,
  p:
    | IAutoMovieMotionHumanBallSport.IDribbleRelease
    | (Omit<IAutoMovieMotionHumanBallSport.IAimedRelease, "kind"> & {
        kind: Exclude<CourtBallKind, "dribbleRelease">;
      }),
): ReturnType<typeof performLayered> {
  const ball: string = p.prop;
  const { places, flight, single, depth, lean, prepare, attack, rises }: ICourtBall =
    RELEASES[p.kind];
  return playCourtRelease(context, {
    ball,
    hands: single === true ? { one: p.hand } : "both",
    prepare,
    attack,
    depth,
    lean,
    ...(rises === undefined ? {} : { rises }),
    goal: (side, key, held) =>
      held
        ? carried(ball, side, places[key], single === true)
        : laid(ball, side, places[key], single === true),
    elbow: { type: "preset", preset: "forward" },
    ...(p.kind === "dribbleRelease"
      ? { aim: { type: "rebound" as const } }
      : {
          watch: floorPoint(p.at),
          aim: {
            type: "target" as const,
            target:
              p.kind === "bouncePass"
                ? {
                    type: "proportional" as const,
                    of: floorPoint(p.at),
                    y: { radii: { [ball]: 1 } },
                  }
                : floorPoint(p.at),
            duration: p.flightDuration ?? flight,
            tolerance: 0,
          },
        }),
    manner: p.manner,
  });
}

/** Lay an open palm at its place. */
function laid(
  ball: string,
  side: AutoMovieHumanSide,
  place: IPalm,
  single: boolean,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side, surface: "palm" },
    target: placed(side, place, single ? "shoulder" : { ball }),
    align: "frame",
    track: "live",
  };
}

/**
 * Carry the ball's centre, one radius off a lone palm or midway between two,
 * with the hands free to turn about it.
 */
function carried(
  ball: string,
  side: AutoMovieHumanSide,
  place: IPalm,
  single: boolean,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "held", prop: ball },
    target: single
      ? {
          type: "proportional",
          of: placed(side, place, "shoulder"),
          y: { radii: { [ball]: 1 } },
        }
      : {
          type: "proportional",
          of: BASKETBALL_SHOULDER_FRAME,
          y: armLengths(place.at[1]),
          z: armLengths(place.at[2]),
        },
    align: "frame",
    tolerance: { rotation: { type: "angle", degrees: 180 } },
    track: "live",
  };
}

/** A palm's frame before the shoulders, its fingers up, or ahead over a low ball. */
function placed(
  side: AutoMovieHumanSide,
  { at, normal }: IPalm,
  beside: "shoulder" | { ball: string },
): IAutoMovieMotionFrameTargetProportional {
  const sign: 1 | -1 = side === "left" ? 1 : -1;
  const y: IAutoMovieVector3 = {
    x: sign * normal[0],
    y: normal[1],
    z: normal[2],
  };
  return {
    type: "proportional",
    of: BASKETBALL_SHOULDER_FRAME,
    x: {
      shares: {
        ...(beside === "shoulder" ? { shoulderHalfWidth: sign } : {}),
        upperArm: sign * at[0],
        forearm: sign * at[0],
      },
      ...(beside === "shoulder" ? {} : { radii: { [beside.ball]: sign } }),
    },
    y: armLengths(at[1]),
    z: armLengths(at[2]),
    facing: {
      y,
      z: normal[1] === -1 ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 },
      exact: "y",
    },
  };
}
