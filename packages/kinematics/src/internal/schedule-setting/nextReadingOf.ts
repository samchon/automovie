import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * The next second behind another one at which a statement reads a coordinate, or the end of its body.
 *
 * @param begins Further seconds that count, such as those at which it is locked.
 */
export function nextReadingOf(
  {
    staging,
    reads,
    schedule: { seconds },
  }: Pick<ITimed, "staging" | "reads" | "schedule">,
  { body, interval }: Pick<IAutoMovieResolvedPieces, "body" | "interval">,
  coordinate: number,
  second: number,
  begins: readonly number[],
): number {
  let next = interval.end;
  const consider = (at: number): void => {
    if (second < at && at < next) next = at;
  };
  for (const at of begins) consider(at);
  for (const statement of reads.bodies[body]!.coordinates[coordinate]!) {
    const own = staging.statements[statement]!;
    const span = statementInterval(own, { seconds });
    if (span === null) continue;
    consider(span.start);
    consider(span.end);
    for (const moment of own.moments) {
      const at = seconds[moment]!;
      if (at < span.end) consider(at);
    }
  }
  return next;
}
