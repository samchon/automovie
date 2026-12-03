import type {
  AutoMovieCameraFraming,
  IAutoMovieGrammarDiagnostic,
  IAutoMovieGrammarSubjectObservation,
  IAutoMovieInspectGrammarCut,
  IAutoMovieNormalizedGrammarShot,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { cameraBearingAngleDegrees } from "./cameraBearingAngleDegrees";
import { inspectAxis } from "./inspectAxis";
import { inspectEyeline } from "./inspectEyeline";
import { inspectScreenDirection } from "./inspectScreenDirection";

/**
 * Appends every film-grammar finding of one cut to `diagnostics`, filed on
 * the incoming shot, in this order: axis crossing, eyeline, jump cut,
 * displacement re-establishing, screen direction, then entrant
 * re-establishing.
 *
 * The axis finding needs both shots to state the same action axis, neither to
 * cross it visibly, and the camera to stand on opposite sides at the two
 * boundaries. The eyeline finding needs the incoming primary subject's gaze
 * to reverse or continue the outgoing one, and reads the wrong screen
 * relation. The jump-cut, displacement and screen-direction findings need
 * both shots to share their primary subject: a same measured size with a
 * camera-bearing change below the angle threshold, a subject displacement
 * beyond the distance threshold into a shot that is not wide, or a reversed
 * horizontal screen motion. The entrant finding names the first subject in id
 * order that the outgoing shot did not observe, when the incoming shot is
 * measured and not wide and no displacement finding was filed.
 *
 * @param diagnostics Finding list of the read, appended to in filing order.
 * @param previous Normalized outgoing shot of the cut.
 * @param incoming Normalized incoming shot of the cut.
 * @param sizeOf Measured size of a shot at a boundary; the read memoizes it.
 * @param thresholds Smallest non-jump bearing change in degrees and largest
 *   displacement in metres that needs no wide shot.
 */
export function inspectGrammarCut(
  diagnostics: IAutoMovieGrammarDiagnostic[],
  previous: IAutoMovieNormalizedGrammarShot,
  incoming: IAutoMovieNormalizedGrammarShot,
  sizeOf: (
    shot: IAutoMovieNormalizedGrammarShot,
    boundary: "start" | "end",
  ) => AutoMovieCameraFraming | null,
  thresholds: IAutoMovieInspectGrammarCut.IThresholds,
): void {
  inspectAxis(diagnostics, previous, incoming);
  inspectEyeline(diagnostics, previous, incoming);
  const incomingSize: AutoMovieCameraFraming | null = sizeOf(
    incoming,
    "start",
  );
  // Each shot is the incoming side of exactly one cut, so a displacement
  // finding filed here is the only re-establishing finding it can carry.
  let reestablished: boolean = false;
  if (
    previous.primarySubject !== null &&
    previous.primarySubject === incoming.primarySubject
  ) {
    const subjectId: string = previous.primarySubject;
    const outgoing: IAutoMovieGrammarSubjectObservation =
      previous.subjectById.get(subjectId)!;
    const arriving: IAutoMovieGrammarSubjectObservation =
      incoming.subjectById.get(subjectId)!;
    const previousSize: AutoMovieCameraFraming | null = sizeOf(
      previous,
      "end",
    );
    const cutAngle: number = cameraBearingAngleDegrees(
      outgoing.end,
      arriving.start,
      previous.camera.end.position,
      incoming.camera.start.position,
    );
    if (
      previousSize !== null &&
      previousSize === incomingSize &&
      cutAngle < thresholds.minimumCutAngleDegrees
    )
      diagnostics.push({
        code: "grammar-jump-cut",
        severity: "warning",
        shot: incoming.id,
        previousShot: previous.id,
        fact: `cut "${previous.id}" -> "${incoming.id}" keeps ${subjectId} at ${incomingSize} size while camera bearing changes ${AutoMovieEngineMath.roundToThousandths(cutAngle)} degrees`,
        impact:
          "the small same-size spatial change can read as an accidental jump",
        recovery: `move camera "${incoming.id}" at least ${thresholds.minimumCutAngleDegrees} degrees around "${subjectId}", change shot size, insert a neutral cutaway, or mark jump-cut`,
      });
    const displacement: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(arriving.start, outgoing.end),
    );
    if (
      displacement > thresholds.reestablishDistance &&
      incomingSize !== null &&
      incomingSize !== "wide"
    ) {
      reestablished = true;
      diagnostics.push({
        code: "grammar-reestablish",
        severity: "warning",
        shot: incoming.id,
        previousShot: previous.id,
        fact: `"${subjectId}" moves ${AutoMovieEngineMath.roundToThousandths(displacement)}m across the cut into a ${incomingSize} shot`,
        impact:
          "the audience loses the subject's new spatial relation without a wide orientation view",
        recovery: `make "${incoming.id}" wide, insert a neutral establishing shot before it, or mark tight-reestablish`,
      });
    }
    inspectScreenDirection(diagnostics, previous, incoming, outgoing, arriving);
  }
  if (reestablished || incomingSize === null || incomingSize === "wide") return;
  const entrant: IAutoMovieGrammarSubjectObservation | undefined =
    incoming.subjects.find(
      (subject: IAutoMovieGrammarSubjectObservation): boolean =>
        previous.subjectById.has(subject.id) === false,
    );
  if (entrant === undefined) return;
  diagnostics.push({
    code: "grammar-reestablish",
    severity: "warning",
    shot: incoming.id,
    previousShot: previous.id,
    fact: `"${entrant.id}" first enters the edit in a ${incomingSize} shot`,
    impact:
      "the audience has no wide spatial introduction for the newly visible subject",
    recovery: `introduce "${entrant.id}" in a wide or neutral establishing shot before "${incoming.id}", or mark tight-reestablish`,
  });
}
