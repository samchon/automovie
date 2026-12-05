import {
  AutoMovieGrammarStyleIntent,
  IAutoMovieCamera,
  IAutoMovieMotion,
  IAutoMovieReviewNote,
  IAutoMovieSceneNode,
  IAutoMovieShotPerformance,
  type IAutoMovieGrammarDiagnostic,
  type IAutoMovieGrammarDiagnosticsToReviewNotes,
  type IAutoMovieGrammarInput,
  type IAutoMovieGrammarReading,
  type IAutoMovieGrammarStyleClaim,
  type IAutoMovieNormalizedGrammarShot,
  type IAutoMovieReviewVisualRead,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEngineGrammarStyleSuppression } from "./AutoMovieEngineGrammarStyleSuppression";
import { DEFAULT_ASPECT } from "../internal/film-shared/DEFAULT_ASPECT";
import { DEFAULT_CONTACT_RADIUS } from "../internal/film-grammar/DEFAULT_CONTACT_RADIUS";
import { DEFAULT_MINIMUM_CUT_ANGLE_DEGREES } from "../internal/film-grammar/DEFAULT_MINIMUM_CUT_ANGLE_DEGREES";
import { DEFAULT_REESTABLISH_DISTANCE } from "../internal/film-grammar/DEFAULT_REESTABLISH_DISTANCE";
import { DEFAULT_FRAME_RATE } from "../internal/production-clock/DEFAULT_FRAME_RATE";
import { DEFAULT_SILHOUETTE_RADIUS } from "../internal/film-grammar/DEFAULT_SILHOUETTE_RADIUS";
import type { IPerformer } from "../internal/film-grammar/IPerformer";
import type { IGrammarShotSizes } from "../internal/film-grammar/IGrammarShotSizes";
import { assertGrammarPositive } from "../internal/film-grammar/assertGrammarPositive";
import { cameraNotes } from "../internal/film-grammar/cameraNotes";
import { claimKey } from "../internal/film-grammar/claimKey";
import { inspectGrammarCut } from "../internal/film-grammar/inspectGrammarCut";
import { inspectShotSize } from "../internal/film-grammar/inspectShotSize";
import { missNote } from "../internal/film-grammar/missNote";
import { normalizeGrammarShot } from "../internal/film-grammar/normalizeGrammarShot";
import { prepareGrammarShotSizes } from "../internal/film-grammar/prepareGrammarShotSizes";
import { prepareWorldRootAt } from "../internal/film-grammar/prepareWorldRootAt";

/** Read film grammar and review a shot's visual read. */
export namespace AutoMovieEngineGrammar {
  /**
   * Reads an ordered edit mechanically and reports the film-grammar findings no
   * declared exception excepted, together with the declarations that excepted
   * nothing.
   *
   * Every shot is validated and canonicalized by `normalizeGrammarShot`, and
   * the read throws on the first malformed observation, on a duplicate shot id,
   * or on a threshold that is not positive. It then files, in this order, a
   * shot-size finding per shot whose measured size at either boundary differs
   * from its declared size; for each cut, an axis-crossing, an eyeline, a
   * jump-cut, a displacement re-establishing and a screen-direction finding,
   * then an entrant re-establishing finding when the displacement one was not
   * filed; and one advisory pacing finding for a non-empty edit. A finding is
   * excepted when its shot declares the style intent
   * `AutoMovieEngineGrammarStyleSuppression` maps to its code, and pacing is
   * excepted when any shot declares `rhythmic-pacing`.
   *
   * Shot order is editorial meaning and is kept. Subject order and action-axis
   * endpoint order are canonicalized, so they cannot change the result, and the
   * read uses no seed, clock, scene mutation or renderer.
   *
   * @param props The edited shots and the jump-cut and re-establish thresholds.
   * @returns The unexcepted findings in filing order and the unexercised
   *   claims.
   */
  export function readFilmGrammar(
    props: IAutoMovieGrammarInput,
  ): IAutoMovieGrammarReading {
    const minimumCutAngleDegrees: number =
      props.minimumCutAngleDegrees ?? DEFAULT_MINIMUM_CUT_ANGLE_DEGREES;
    const reestablishDistance: number =
      props.reestablishDistance ?? DEFAULT_REESTABLISH_DISTANCE;
    assertGrammarPositive(minimumCutAngleDegrees, "minimumCutAngleDegrees");
    assertGrammarPositive(reestablishDistance, "reestablishDistance");
    const shots: IAutoMovieNormalizedGrammarShot[] = props.shots.map(
      (
        shot: IAutoMovieGrammarInput["shots"][number],
      ): IAutoMovieNormalizedGrammarShot => normalizeGrammarShot(shot),
    );
    shots.forEach(
      (shot: IAutoMovieNormalizedGrammarShot, index: number): void => {
        if (
          shots.findIndex(
            (other: IAutoMovieNormalizedGrammarShot): boolean =>
              other.id === shot.id,
          ) < index
        )
          throw new Error(`Film grammar shot id "${shot.id}" is duplicated.`);
      },
    );
    const sizes: IGrammarShotSizes[] = prepareGrammarShotSizes(shots);

    const diagnostics: IAutoMovieGrammarDiagnostic[] = [];
    shots.forEach((shot: IAutoMovieNormalizedGrammarShot, i: number): void =>
      inspectShotSize(diagnostics, shot, sizes[i]!),
    );
    for (let i: number = 1; i < shots.length; ++i)
      inspectGrammarCut(
        diagnostics,
        shots[i - 1]!,
        shots[i]!,
        sizes[i - 1]!.end,
        sizes[i]!.start,
        { minimumCutAngleDegrees, reestablishDistance },
      );
    if (shots.length !== 0) {
      const sum: number = shots.reduce(
        (sum: number, shot: IAutoMovieNormalizedGrammarShot): number =>
          sum + shot.duration,
        0,
      );
      const average: number = sum / shots.length;
      diagnostics.push({
        code: "grammar-pacing",
        severity: "advisory",
        shot: shots[shots.length - 1]!.id,
        previousShot: null,
        fact: `edited durations are [${shots
          .map(
            (shot: IAutoMovieNormalizedGrammarShot): string =>
              `${AutoMovieEngineMath.roundToThousandths(shot.duration)}s`,
          )
          .join(
            ", ",
          )}], average shot length ${AutoMovieEngineMath.roundToThousandths(average)}s`,
        impact:
          "the duration series is the measurable basis for judging whether the cut rhythm serves the beat",
        recovery:
          "compare the duration series with the intended dramatic cadence, then trim, extend, or explicitly mark rhythmic-pacing",
      });
    }
    // Which declaration excepted which finding is decided exactly once, here,
    // while the decision is being made. Recomputing it downstream from the same
    // table is how a suppression and a report of that suppression come to
    // disagree about the same edit.
    const exercised: string[] = [];
    const reported: IAutoMovieGrammarDiagnostic[] = diagnostics.filter(
      (diagnostic: IAutoMovieGrammarDiagnostic): boolean => {
        if (diagnostic.code === "grammar-pacing") {
          // Pacing is the one film-wide finding, so any participating shot's
          // marker excepts it and every such marker is exercised by it.
          const marked: IAutoMovieNormalizedGrammarShot[] = shots.filter(
            (shot: IAutoMovieNormalizedGrammarShot): boolean =>
              shot.styleIntent.includes("rhythmic-pacing"),
          );
          for (const shot of marked)
            exercised.push(claimKey(shot.id, "rhythmic-pacing"));
          return marked.length === 0;
        }
        const shot: IAutoMovieNormalizedGrammarShot = shots.find(
          (candidate: IAutoMovieNormalizedGrammarShot): boolean =>
            candidate.id === diagnostic.shot,
        )!;
        const intent: AutoMovieGrammarStyleIntent | undefined =
          shot.styleIntent.find(
            (candidate: AutoMovieGrammarStyleIntent): boolean =>
              AutoMovieEngineGrammarStyleSuppression[candidate] ===
              diagnostic.code,
          );
        if (intent === undefined) return true;
        exercised.push(claimKey(shot.id, intent));
        return false;
      },
    );
    const claims: IAutoMovieGrammarStyleClaim[] = shots.flatMap(
      (shot: IAutoMovieNormalizedGrammarShot): IAutoMovieGrammarStyleClaim[] =>
        shot.styleIntent.map(
          (intent: AutoMovieGrammarStyleIntent): IAutoMovieGrammarStyleClaim => ({
            shot: shot.id,
            intent,
          }),
        ),
    );
    return {
      reported,
      unmatched: claims.filter(
        (claim: IAutoMovieGrammarStyleClaim): boolean =>
          exercised.includes(claimKey(claim.shot, claim.intent)) === false,
      ),
    };
  }

  /**
   * File film-grammar findings as visual review notes on one beat.
   *
   * Each diagnostic becomes one `visual`-tier note, in input order, whose
   * `issue` reads `<code>: <fact>; <impact>` and whose `suggestion` is the
   * diagnostic's `recovery`. The note shape has no severity or shot field, so
   * `severity`, `shot` and `previousShot` are not carried: the caller passes
   * the findings of one shot or its incoming cut, so `beat` locates the note,
   * and an `"error"` finding files at the same tier as a `"warning"`.
   * `reviewVisualRead` puts these notes ahead of its own framing, contact and
   * silhouette notes.
   *
   * @returns One new note per diagnostic, in the same order.
   */
  export function grammarDiagnosticsToReviewNotes(
    props: IAutoMovieGrammarDiagnosticsToReviewNotes.IProps,
  ): IAutoMovieReviewNote[] {
    return props.diagnostics.map(
      (diagnostic: IAutoMovieGrammarDiagnostic): IAutoMovieReviewNote => ({
        beat: props.beat,
        tier: "visual",
        issue: `${diagnostic.code}: ${diagnostic.fact}; ${diagnostic.impact}`,
        suggestion: diagnostic.recovery,
      }),
    );
  }

  /**
   * Engine-computed visual-read metrics for one compiled shot, filed as
   * advisory `tier: "visual"` review notes after any film-grammar findings
   * passed in. They never fail a gate; they give the review backlog measurable
   * facts about whether the action reads.
   *
   * Every metric reads a performer's world root: its performance's motion
   * sampled at `max(0, t - startOffset)` and folded through its staged node. A
   * performance whose node or motion is missing, or that plays no motion, is
   * skipped.
   *
   * - **Subject in frame**: sampled at `sampleRate` from 0 to the shot's end, a
   *   performer whose root leaves the live camera's frustum, behind the near
   *   plane, past the far plane, or outside the vertical field of view and the
   *   `aspect`-derived horizontal one, gets one note at the first such time.
   * - **Silhouette separation**: at the same times, two performers whose angular
   *   separation from the camera is smaller than the sum of their angular
   *   radii, `atan(silhouetteRadius / distance)` each, get one note at the
   *   first such time; a pair with either root nearer than the near plane at
   *   that time is left to the framing metric.
   * - **Contact connection**: a `hit` or `contact` event with a point and a
   *   target whose performer's root lies farther than `contactRadius` from the
   *   point at the event time gets one note.
   *
   * The first two metrics need a live camera with a finite field of view in
   * `(0, 180)` degrees and `far > near`; without one they are skipped. A root
   * is a point, so a subject whose body is in frame while its root is not is
   * reported; that approximation holds for all three metrics.
   *
   * @param props The shot, its scene and motions, the metric parameters, and
   *   the grammar findings to file first.
   * @returns The grammar notes followed by the visual-read notes.
   */
  export function reviewVisualRead(
    props: IAutoMovieReviewVisualRead.IProps,
  ): IAutoMovieReviewNote[] {
    function performerOf(
      performance: IAutoMovieShotPerformance,
    ): IPerformer | null {
      const node: IAutoMovieSceneNode | undefined = props.scene.nodes.find(
        (candidate: IAutoMovieSceneNode): boolean =>
          candidate.id === performance.node,
      );
      const motion: IAutoMovieMotion | undefined =
        performance.motion === null
          ? undefined
          : props.motions.find(
              (candidate: IAutoMovieMotion): boolean =>
                candidate.id === performance.motion,
            );
      return node === undefined || motion === undefined
        ? null
        : {
            name: performance.node,
            node,
            motion,
            offset: performance.startOffset,
          };
    }
    const notes: IAutoMovieReviewNote[] = grammarDiagnosticsToReviewNotes({
      beat: props.beat,
      diagnostics: props.grammarDiagnostics ?? [],
    });

    const camera: IAutoMovieCamera | undefined = props.scene.cameras.find(
      (candidate: IAutoMovieCamera): boolean =>
        candidate.id === props.shot.camera,
    );
    if (
      camera !== undefined &&
      camera.fovY > 0 &&
      camera.fovY < 180 &&
      camera.far > camera.near
    )
      notes.push(
        ...cameraNotes({
          beat: props.beat,
          shot: props.shot,
          camera,
          performers: props.shot.performances.flatMap(
            (performance: IAutoMovieShotPerformance): IPerformer[] => {
              const performer: IPerformer | null = performerOf(performance);
              return performer === null ? [] : [performer];
            },
          ),
          times: AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
            0,
            props.shot.duration,
            props.sampleRate ?? DEFAULT_FRAME_RATE,
          ),
          aspect: props.aspect ?? DEFAULT_ASPECT,
          silhouetteRadius: props.silhouetteRadius ?? DEFAULT_SILHOUETTE_RADIUS,
        }),
      );

    const contactRadius: number = props.contactRadius ?? DEFAULT_CONTACT_RADIUS;
    for (const event of props.shot.events ?? []) {
      if (
        (event.kind !== "hit" && event.kind !== "contact") ||
        event.point === null ||
        event.target === null
      )
        continue;
      const performance: IAutoMovieShotPerformance | undefined =
        props.shot.performances.find(
          (candidate: IAutoMovieShotPerformance): boolean =>
            candidate.node === event.target,
        );
      const performer: IPerformer | null =
        performance === undefined ? null : performerOf(performance);
      if (performer === null) continue;
      const distance: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          prepareWorldRootAt(performer)(event.time),
          event.point,
        ),
      );
      if (distance > contactRadius)
        notes.push(missNote(props.beat, event, distance, contactRadius));
    }
    return notes;
  }
}
