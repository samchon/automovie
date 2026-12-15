import {
  IAutoMovieReviewNote,
  type IAutoMovieGrammarDiagnosticsToReviewNotes,
  type IAutoMovieGrammarInput,
  type IAutoMovieGrammarReading,
  type IAutoMovieReviewVisualRead,
} from "@automovie/interface";

import { grammarDiagnosticsToReviewNotes as grammarDiagnosticsToReviewNotesImplementation } from "../../internal/film-grammar/grammarDiagnosticsToReviewNotes";
import { readFilmGrammar as readFilmGrammarImplementation } from "../../internal/film-grammar/readFilmGrammar";
import { reviewVisualRead as reviewVisualReadImplementation } from "../../internal/film-grammar/reviewVisualRead";

/** Read film grammar and review a shot's visual read. */
export namespace AutoMovieCoreGrammar {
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
   * `AutoMovieCoreGrammarStyleSuppression` maps to its code, and pacing is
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
    return readFilmGrammarImplementation(props);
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
    return grammarDiagnosticsToReviewNotesImplementation(props);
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
    return reviewVisualReadImplementation(props);
  }
}
