import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { runOut } from "../curve-writing/runOut";
import type { IMovedFrame } from "../frame-adding/IMovedFrame";
import { layAdded } from "../frame-adding/layAdded";
import { EMPTY_OUTSIDE } from "../outside-influence/EMPTY_OUTSIDE";
import type { IMovement } from "./IMovement";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { ITimed } from "./ITimed";
import { overlayAdded } from "./overlayAdded";
import { playMovement } from "./playMovement";
import { resumeLaid } from "./resumeLaid";

/**
 * Put what is finished before the first step of a leg, so that every body goes on from there.
 *
 * A body that nothing concerned keeps its whole movement. One that begins in the leg keeps its curves
 * up to the second and goes on from the place and the speed that it has there. Every layer is carried on
 * by itself, so no addition and no correction counts twice.
 *
 * @param laid The movement as the new plan states it, from the begin of the staging on.
 */
export function resumeMovement(
  timed: ITimed,
  laid: Pick<IMovement, "stated" | "added">,
  { bodies, finished, loose }: Pick<IOpenedLeg, "bodies" | "finished" | "loose">,
): IAutoMovieStagingResult<IMovement> {
  const second: number = timed.schedule.seconds[timed.begin]!;
  // Bodies whose released loose run ended before this leg go on from their played state; their
  // finished fade already lies before the leg and is not laid again.
  const ended: ReadonlySet<number> = new Set(
    loose.flatMap(({ runs }) => runs.flatMap((run) =>
      run.interval.end < second
        ? run.pieces.flatMap(({ body }) => bodies.has(body) ? [body] : [])
        : [])),
  );
  const stated: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = resumeLaid(
    timed,
    laid.stated,
    { bodies, finished, ...(finished === null ? {} : { played: finished.pieces }), ended },
  );
  if (!stated.success) return stated;
  const front: Omit<IMovement, "pieces" | "slips"> = finished ?? {
    stated: [], added: laid.added, led: [], taken: [], corrections: [], raised: [], moved: [], masses: [], runs: [], outside: EMPTY_OUTSIDE,
  };
  const isOfBegun = ({ statement }: IMovedFrame["targets"][number]): boolean =>
    timed.reads.statements[statement]!.changes.some((body) => bodies.has(body));
  // The correction starts above the new leg's additions. playMovement can reuse this layer.
  const added: IMovement["added"] = finished === null || laid.added.statements.length === 0
    ? laid.added
    : layAdded(timed, stated.value, laid.added, front);
  return playMovement(timed, {
    ...front,
    stated: stated.value,
    added,
    corrections: finished === null ? [] : [
      ...finished.corrections,
      ...runOut(timed, finished, bodies, second, overlayAdded(stated.value, added), added.parts),
    ],
    runs: loose.flatMap(({ members, runs }) => runs
      .filter((run) => !(run.interval.end < second &&
        run.pieces.length > 0 && run.pieces.every(({ body }) => ended.has(body))))
      .map((run) => ({ members, run }))),
    // The leg finds anew where the additions of its bodies want their frames.
    moved: front.moved.filter(({ targets }) => !targets.some(isOfBegun)),
    ...(finished === null ? {} : { resumed: finished.pieces }),
  });
}
