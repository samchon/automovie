import type { IAutoMovieResolvedPieces } from "@automovie/interface";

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
  const moments: readonly number[] = Array.from(
    reads.bodies[body]!.coordinates[coordinate]!,
  ).flatMap((statement) => {
    const { from, to, moments: named } = staging.statements[statement]!;
    return [from, to, ...named]
      .filter((moment) => moment >= 0)
      .map((moment) => seconds[moment]!);
  });
  return Math.min(
    interval.end,
    ...[...moments, ...begins].filter((one) => one > second),
  );
}
