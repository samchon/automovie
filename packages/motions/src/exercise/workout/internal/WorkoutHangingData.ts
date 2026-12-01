import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { poseBones } from "../../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../../posture/internal/resolveHumanPosture";
import { ExerciseKey } from "../../internal/ExerciseKey";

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
    return ExerciseKey.from(
      body,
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
   * bracket is no wider than `RESOLUTION`, once per body and flexion.
   * Parameter body: The body.
   * Parameter shoulder: The shoulders' flexion, degrees; the hang's when
   * absent.
   * Returns: Degrees.
   */
  export function grip(
    body: IAutoMovieMotionHumanBody,
    shoulder: number = SHOULDER,
  ): number {
    let solved: Map<number, number> | undefined = GRIPS.get(body);
    if (solved === undefined) GRIPS.set(body, (solved = new Map()));
    const known: number | undefined = solved.get(shoulder);
    if (known !== undefined) return known;
    // Whether the grips stand wider than the free grip at an abduction.
    function wide(raise: number): boolean {
      const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        poseBones(
          body,
          resolveHumanPosture(
            body,
            ExerciseKey.posed(
              ExerciseKey.from(body, {}, { shoulder, raise, elbow: ELBOW }),
              0,
            ),
          ).pose,
        );
      const hands: number = AutoMovieEngineVector3.distance(
        ExerciseKey.at(body, bones, "gripLeft"),
        ExerciseKey.at(body, bones, "gripRight"),
      );
      const shoulders: number = AutoMovieEngineVector3.distance(
        bones.get("leftUpperArm")!.worldPosition,
        bones.get("rightUpperArm")!.worldPosition,
      );
      return hands > FREE_GRIP * shoulders;
    }
    let lo: number = -30;
    let hi: number = 0;
    while (hi - lo > RESOLUTION) {
      const mid: number = (lo + hi) / 2;
      if (wide(mid)) lo = mid;
      else hi = mid;
    }
    const raise: number = (lo + hi) / 2;
    solved.set(shoulder, raise);
    return raise;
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
}

/*
 * Each body's hanging grip abduction by shoulder flexion, degrees, solved on
 * first use.
 */
const GRIPS: WeakMap<
  IAutoMovieMotionHumanBody,
  Map<number, number>
> = new WeakMap();
