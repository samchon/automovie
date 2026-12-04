import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { exerciseKeyStanding } from "../../internal/exercise-keys/exerciseKeyStanding";
import { prepareExerciseKeyFrom } from "../../internal/exercise-keys/prepareExerciseKeyFrom";
import { WorkoutKind } from "./WorkoutKind";

/*
 * A standing kind: the named bones stay where they stand.
 * Parameter pin: The bones that stay.
 * Parameter supports: The parts that bear.
 * Parameter enter: Seconds from standing to the first posture; 0 when it is
 * standing.
 * Parameter reps: Repetitions when the author names none.
 * Parameter route: The postures of one repetition.
 * Parameter alternate: Whether every other repetition is mirrored; `false` when
 * absent.
 * Parameter strides: Whether the feet move into a stance of the kind's own; `false`
 * when absent, and the bearing feet are then held where they stand.
 * Returns: The kind.
 */
function standingKind(
  pin: readonly AutoMovieHumanoidBone[],
  supports: readonly IAutoMovieMotionHumanWorkoutKind.ISupport[],
  enter: number,
  reps: number,
  route: IAutoMovieMotionHumanWorkoutKind["route"],
  alternate: boolean = false,
  strides: boolean = false,
): IAutoMovieMotionHumanWorkoutKind {
  return {
    base: "standing",
    anchor: "stance",
    pin,
    supports,
    enter,
    count: reps,
    route,
    alternate,
    strides,
  };
}

/*
 * What the standing kinds of the workout law share: the supports of a standing
 * body, the record of a kind whose pinned bones stay where they stand, and the
 * stances whose angles are solved on the body so both feet reach the floor.
 */
export namespace WorkoutStance {
  /* A standing workout kind over its pinned bones and supports (`standingKind`). */
  export const kind: typeof standingKind = standingKind;

  /*
   * Both feet bear.
   */
  export const FEET: readonly IAutoMovieMotionHumanWorkoutKind.ISupport[] = [
    { part: "leftFoot", kind: "plant" },
    { part: "rightFoot", kind: "plant" },
  ];

  /*
   * The left foot bears.
   */
  export const LEFT: readonly IAutoMovieMotionHumanWorkoutKind.ISupport[] = [
    { part: "leftFoot", kind: "plant" },
  ];

  /*
   * The two feet's ankles.
   */
  export const ANKLES: readonly AutoMovieHumanoidBone[] = [
    "leftFoot",
    "rightFoot",
  ];

  /*
   * Prepare standing, as the step every repetition returns to (`recover`,
   * `stood`).
   * Parameter body: The body.
   * Returns: The reader of the step by the seconds taken to return to it.
   */
  export function prepareRest(
    body: IAutoMovieMotionHumanBody,
  ): (duration: number) => IAutoMovieMotionHumanWorkoutKind.IStep {
    const standing: IAutoMovieMotionHumanExerciseKey.IKey =
      exerciseKeyStanding(body);
    return (duration: number): IAutoMovieMotionHumanWorkoutKind.IStep =>
      WorkoutKind.step(standing, duration, "recover", "stood");
  }

  /*
   * The front thigh's forward angle of a split stance whose straight back leg
   * leans back by an angle: the front shank stays upright and both feet stand
   * on the floor.
   * Parameter body: The body.
   * Parameter back: The back leg's lean from the vertical, degrees.
   * Returns: Degrees; the front hip's and knee's flexion under an upright
   * trunk.
   */
  export function split(body: IAutoMovieMotionHumanBody, back: number): number {
    const thigh: number = body.measure.thigh;
    const shank: number = body.measure.shank;
    const height: number =
      (thigh + shank) * Math.cos((back * Math.PI) / 180) - shank;
    return (
      (Math.acos(Math.max(0, Math.min(1, height / thigh))) * 180) / Math.PI
    );
  }

  /*
   * The straight leg's lean of a stance whose other thigh is bent by an angle
   * over an upright shank: the inverse of `split`.
   * Parameter body: The body.
   * Parameter bent: The bent thigh's angle from the vertical, degrees.
   * Returns: Degrees from the vertical.
   */
  export function straight(
    body: IAutoMovieMotionHumanBody,
    bent: number,
  ): number {
    const thigh: number = body.measure.thigh;
    const shank: number = body.measure.shank;
    return (
      (Math.acos(
        (thigh * Math.cos((bent * Math.PI) / 180) + shank) / (thigh + shank),
      ) *
        180) /
      Math.PI
    );
  }

  /*
   * A split stance under a pitched trunk: the left leg back and straight, the
   * right knee over its foot.
   * Parameter body: The body.
   * Parameter back: The back leg's lean from the vertical, degrees.
   * Parameter trunk: The whole body's part of the key.
   * Parameter arms: The arms' angles.
   * Returns: The key.
   */
  export function stride(
    body: IAutoMovieMotionHumanBody,
    back: number,
    trunk: IAutoMovieMotionHumanExerciseKey.ITrunk,
    arms: IAutoMovieMotionHumanExerciseKey.ILimb,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    const front: number = split(body, back);
    const pitch: number = trunk.pitch ?? 0;
    return prepareExerciseKeyFrom(body)(
      trunk,
      arms,
      { hip: pitch - back, ankle: back },
      { hip: pitch + front, knee: front },
    );
  }
}
