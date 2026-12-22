import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import type { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";

/** How a wind instrument is held to the mouth. */
export interface IWindHold {
  /** The site at the lips. */
  readonly mouthpiece: string;

  /** The hand that carries the instrument. */
  readonly holder: AutoMovieHumanSide;

  /** Where the mouthpiece's +Y and +Z point, +Z ahead of the player and +X to the left. */
  readonly facing: IAutoMovieMotionFrameTargetProportional.IFacing;

  /** The keys under the other hand; a trumpet's valves are named by the score. */
  readonly keys?: string;
}

/** The holds of the three instruments. The slants are authored choices. */
export const WIND_HOLDS = {
  /** Across the mouth, out to the player's right and a little down. */
  flute: {
    mouthpiece: "embouchure", holder: "left", keys: "rightKeyRow",
    facing: { y: { x: -0.15, y: 1, z: -0.3 }, z: { x: 0, y: 0.3, z: 1 } },
  },

  /** Hanging in front from its strap, the mouthpiece level. */
  saxophone: {
    mouthpiece: "mouthpiece", holder: "left", keys: "rightKeys",
    facing: { y: { x: 0, y: 0.2, z: -1 }, z: { x: 0, y: 1, z: 0.2 } },
  },

  /** Straight ahead and a little down. */
  trumpet: {
    mouthpiece: "mouthpiece", holder: "left",
    facing: { y: { x: 0, y: 0.15, z: -1 }, z: { x: 0, y: 1, z: 0.15 } },
  },
} as const satisfies Readonly<Record<string, IWindHold>>;

/** How the body plays with the phrase, from a held-back tone to a solo. */
export interface IWindIntensity {
  /** What a breath lifts, in added clinical degrees. */
  readonly breath: IAutoMovieMotionHumanPose.Angles;

  /** What moves on the beat. */
  readonly moves: readonly Groove.IMove[];
}

/** Three ways of playing. The degrees are authored choices. */
export const WIND_INTENSITIES = {
  soft: {
    breath: { chest: [-3, 0, 0], leftShoulder: [0, 3, 0], rightShoulder: [0, 3, 0] },
    moves: [{ type: "joints", angles: { spine: [0, 2, 0] }, other: { spine: [0, -2, 0] }, pattern: [1, 0, 1, 0] }],
  },
  expressive: {
    breath: { chest: [-5, 0, 0], leftShoulder: [0, 5, 0], rightShoulder: [0, 5, 0] },
    moves: [
      { type: "joints", angles: { spine: [0, 4, 0] }, other: { spine: [0, -4, 0] }, pattern: [1, 0, 1, 0] },
      // The trunk bends back on the first beat of a bar, and the bell goes up with it.
      { type: "joints", angles: { spine: [-6, 0, 0], head: [-4, 0, 0] }, pattern: [1, 0, 0, 0] },
    ],
  },
  solo: {
    breath: { chest: [-7, 0, 0], leftShoulder: [0, 7, 0], rightShoulder: [0, 7, 0] },
    moves: [
      { type: "joints", angles: { spine: [0, 6, 4] }, other: { spine: [0, -6, -4] } },
      { type: "joints", angles: { spine: [-12, 0, 0], head: [-8, 0, 0] }, pattern: [1, 0, 0.6, 0] },
      { type: "bounce", knee: 14, pitch: 0 },
    ],
  },
} as const satisfies Readonly<Record<string, IWindIntensity>>;
