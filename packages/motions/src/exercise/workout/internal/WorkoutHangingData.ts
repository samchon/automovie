import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";
import { prepareExerciseKeyFrom } from "../../../internal/exercise-keys/prepareExerciseKeyFrom";
import { prepareExerciseKeyAt } from "../../../internal/exercise-keys/prepareExerciseKeyAt";
import { exerciseKeyPosed } from "../../../internal/exercise-keys/exerciseKeyPosed";

export namespace WorkoutHangingData {
  /*
   * The hanging shoulders' flexion, degrees: the arms overhead.
   */
  export const SHOULDER: number = 178;

  /*
   * The hanging elbows' flexion, degrees: the arms near straight.
   */
  export const ELBOW: number = 3;

  /*
   * The hands' spacing on the bar over the shoulders' breadth: a freely chosen
   * pronated pull-up grip is 20.04% wider than the biacromial breadth on
   * average (Ortega-Rodríguez et al. 2021, Res Q Exerc Sport 92:651, DOI
   * 10.1080/02701367.2020.1762835), the shoulders' breadth read as the
   * shoulder joints' spacing.
   */
  export const FREE_GRIP: number = 1.2;

  /*
   * The grip abduction's resolution, degrees: the film's angle refinement
   * (`AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE`), half a degree, which
   * moves a hand about 4 mm on the bar.
   */
  export const RESOLUTION: number =
    AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;

  /*
   * Hanging at the arms' length, the hands the free grip apart (`grip`).
   */
  export function hang(
    body: IAutoMovieMotionHumanBody,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    return prepareExerciseKeyFrom(body)(
      {},
      { shoulder: SHOULDER, raise: grip(body), elbow: ELBOW },
    );
  }

  /*
   * The hanging arms' abduction that sets the hands' grips on the bar the free
   * grip apart (`FREE_GRIP`) at a shoulder flexion, degrees, so the hands keep
   * one grip on the bar as the body swings under it. With the arms raised
   * overhead (150 degrees and on) a positive abduction carries the hands across
   * the midline (10 degrees left the thumbs 26 to 50 mm apart, crossing on the
   * bar), so the grip lies on the negative side, where the spacing falls as the
   * angle rises: found by bisection between -30 and 0 degrees until the
   * bracket is no wider than `RESOLUTION`.
   * Parameter body: The body.
   * Parameter shoulder: The shoulders' flexion, degrees; the hang's when
   * absent.
   * Returns: Degrees.
   */
  export function grip(
    body: IAutoMovieMotionHumanBody,
    shoulder: number = SHOULDER,
  ): number {
    const wide: (raise: number) => boolean = prepareWide(body, shoulder);
    let lo: number = -30;
    let hi: number = 0;
    while (hi - lo > RESOLUTION) {
      const mid: number = (lo + hi) / 2;
      if (wide(mid)) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }

  /*
   * A hanging kind: both hands grip the bar.
   */
  export function kind(
    reps: number,
    route: IAutoMovieMotionHumanWorkoutKind["route"],
  ): IAutoMovieMotionHumanWorkoutKind {
    return {
      base: "hanging",
      anchor: "bar",
      pin: ["gripLeft", "gripRight"],
      supports: [
        { part: "leftHand", kind: "grip", prop: true },
        { part: "rightHand", kind: "grip", prop: true },
      ],
      enter: 1,
      count: reps,
      route,
    };
  }

  /*
   * Prepare whether the grips stand wider than the free grip at an abduction.
   * Parameter body: The body.
   * Parameter shoulder: The shoulders' flexion, degrees.
   * Returns: The reader of whether the grips are wider, by the abduction,
   * degrees.
   */
  function prepareWide(
    body: IAutoMovieMotionHumanBody,
    shoulder: number,
  ): (raise: number) => boolean {
    const readBones: ReturnType<typeof preparePoseBones> =
      preparePoseBones(body);
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const keyed: ReturnType<typeof prepareExerciseKeyFrom> =
      prepareExerciseKeyFrom(body);
    const left: ReturnType<typeof prepareExerciseKeyAt> =
      prepareExerciseKeyAt(body, "gripLeft");
    const right: ReturnType<typeof prepareExerciseKeyAt> =
      prepareExerciseKeyAt(body, "gripRight");
    return (raise: number): boolean => {
      const bones: IAutoMovieResolvedBones = readBones(
        resolve(
          exerciseKeyPosed(keyed({}, { shoulder, raise, elbow: ELBOW }), 0),
        ).pose,
      );
      const hands: number = AutoMovieEngineVector3.distance(
        left(bones),
        right(bones),
      );
      const shoulders: number = AutoMovieEngineVector3.distance(
        bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
        bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
      );
      return hands > FREE_GRIP * shoulders;
    };
  }
}
