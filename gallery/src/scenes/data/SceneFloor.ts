import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";
import type {
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanGymnastics,
  AutoMovieMotionHumanSport,
} from "@automovie/motions";

/**
 * The postures and seconds of the rolls, the handstand and the sprint start, one of each
 * for every scene that plays them.
 *
 * @todo Waits for the package to bring each of these with the action's name. Then the
 *   scenes state only what differs, and this file goes.
 */
export namespace SceneFloor {
  /** Knees and hips folded over a rounded back. */
  export const TUCK: IAutoMovieMotionHumanExerciseKey.IShape = {
    trunk: { spine: [30, 0, 0], neck: 25 },
    both: { hip: 110, knee: 125 },
  };

  /** With `forwardRoll` or `backwardRoll`. */
  export const ROLL: AutoMovieMotionHumanFloor.IRoll = {
    tuck: TUCK,
    crouch: 0.8,
    invert: 0.5,
    land: 0.5,
    rise: 1.0,
  };

  /** With `handstand`; the scene states the seconds it is held. */
  export const HANDSTAND: Omit<AutoMovieMotionHumanGymnastics.IHandstand, "hold"> = {
    foldSeconds: 0.7,
    invertSeconds: 1.0,
    folded: onHands(120),
    inverted: onHands(180),
  };

  /** With `athletics`; the scene states the seconds in the set position and the blocks. */
  export const SPRINT_START: Omit<
    Extract<AutoMovieMotionHumanSport.ISprintStart, { drive?: never }>,
    "hold" | "on"
  > = {
    front: "left",
    line: { type: "root" },
    frontStep: 0.4,
    rearStep: 0.4,
    raise: 0.5,
    marks: { trunk: { pitch: 60 } },
    set: { trunk: { pitch: 40 } },
    landmarks: {
      frontHip: [{ bone: "leftUpperLeg" }],
      frontKnee: [{ bone: "leftLowerLeg" }],
      frontAnkle: [{ bone: "leftFoot" }],
      frontShoulder: [{ bone: "leftUpperArm" }],
      rearHip: [{ bone: "rightUpperLeg" }],
      rearKnee: [{ bone: "rightLowerLeg" }],
      rearAnkle: [{ bone: "rightFoot" }],
    },
  };

  /** The body turned forward this far with both arms in line with the trunk. */
  function onHands(pitch: number): IAutoMovieMotionHumanExerciseKey.IKey {
    return {
      pitch,
      roll: 0,
      yaw: 0,
      lift: 0,
      joints: { leftUpperArm: [pitch, 0, 0], rightUpperArm: [pitch, 0, 0] },
    };
  }
}
