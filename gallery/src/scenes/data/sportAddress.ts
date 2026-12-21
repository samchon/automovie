import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetBetween,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanRacket,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** The floor midpoint between the performer's soles, turned by the floor heading. */
const FLOOR: IAutoMovieMotionFrameTargetBetween = {
  type: "between",
  a: { type: "site", site: "soleLeft" },
  b: { type: "site", site: "soleRight" },
  axes: "root",
};
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A low two-foot gather and wider landing for the court demonstrations. */
export function racketSplit(): IAutoMovieMotionHumanRacket.ISplitStep {
  const upright: IAutoMovieMotionHumanExerciseKey.IKey = {
    yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {},
  };
  const dip: IAutoMovieMotionHumanExerciseKey.IKey = {
    ...upright,
    pitch: 16,
    joints: {
      leftUpperLeg: [46, 0, 0], rightUpperLeg: [46, 0, 0],
      leftLowerLeg: [65, 0, 0], rightLowerLeg: [65, 0, 0],
      leftFoot: [19, 0, 0], rightFoot: [19, 0, 0],
    },
  };
  return {
    feet: { left: at(0.28, 0, 0.04), right: at(-0.28, 0, -0.04) },
    dip: { seconds: 0.3, posture: dip },
    takeoff: { seconds: 0.2, posture: upright },
    flight: { seconds: 0.18, posture: upright },
    absorb: { seconds: 0.2, posture: dip },
    settle: { seconds: 0.3, posture: upright },
  };
}

/** Tennis ready position, with the second hand at the racket's fork when held. */
export function racketReady(
  hold: number,
  implement?: string,
): IAutoMovieMotionHumanRacket.IParams {
  const base: IAutoMovieMotionHumanRacket.IStance = stance(0.22);
  return {
    kind: "readyPosition",
    hold,
    ...(implement === undefined
      ? {
          address: {
            ...base,
            hands: {
              left: at(0.17, 1.14, 0.28),
              right: at(-0.17, 1.14, 0.28),
            },
          },
        }
      : {
          implement,
          address: {
            ...base,
            tool: {
              frame: FLOOR,
              pose: {
                position: { x: -0.14, y: 0.96, z: 0.28 },
                rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-24),
              },
              support: "throat",
              freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
            },
          },
        }),
  };
}

/** Authored clubhead and stance posture for a golf address. */
export interface IGolfAddressPose {
  /** Trunk forward lean, degrees. */
  lean: number;
  /** Shaft tilt angle about +X, degrees. */
  shaftAngle: number;
  /** Clubhead address position in the floor midpoint frame, metres. */
  position: { x: number; y: number; z: number };
}

/** The clubhead stays near the ground with the shaft leaning back to both hands. */
export function golfAddress(
  implement: string,
  hold: number,
  pose: IGolfAddressPose,
): IAutoMovieMotionHumanRacket.IParams {
  const face = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  const shaft = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
    pose.shaftAngle,
  );
  return {
    kind: "golfAddress",
    implement,
    hold,
    address: {
      ...stance(0.21),
      lean: pose.lean,
      tool: {
        frame: FLOOR,
        pose: {
          position: pose.position,
          rotation: AutoMovieGeometryQuaternion.multiply(shaft, face),
        },
        support: "supportGrip",
        freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
      },
    },
  };
}

/** Wait for the pitch with both hands on the bat's separate grip sites. */
export function battingAddress(bat: string): IAutoMovieMotionHumanBaseball.IParams {
  return {
    kind: "battingStance",
    bat,
    hold: 0.7,
    address: {
      ...stance(0.23),
      tool: {
        frame: FLOOR,
        pose: {
          position: { x: -0.1, y: 1.26, z: 0.23 },
          rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(20),
        },
        support: "supportGrip",
        freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
      },
    },
  };
}

function stance(halfWidth: number): IAutoMovieMotionHumanRacket.IStance {
  return {
    feet: { left: at(halfWidth, 0, 0.04), right: at(-halfWidth, 0, -0.04) },
    step: [0.2, 0.43],
    recovery: 0.3,
  };
}

function at(x: number, y: number, z: number): IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTarget> {
  return {
    type: "offset",
    of: FLOOR,
    transform: { position: { x, y, z }, rotation: IDENTITY },
  };
}
