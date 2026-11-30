import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

/* Find the latest movement begun by this second on an ordered clock. */
export function latestMotion<Motion extends { start: number }>(
  motions: readonly Motion[],
  seconds: number,
): Motion | undefined {
  const first: Motion | undefined = motions[0];
  if (first === undefined || seconds < first.start) return undefined;
  const last: Motion = motions[motions.length - 1]!;
  if (seconds >= last.start) return last;
  return motions[
    AutoMovieEngineKeyframeSearch.segment(
      motions.length,
      (index: number): number => motions[index]!.start,
      seconds,
      "next",
    )
  ];
}
