import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

/** Read the first declared stop at or after lift and before touchdown. */
export function prepareLeggedStopLookup(
  stops: readonly number[],
): (lift: number, touchdown: number) => number | undefined {
  // With four stops or fewer, the search can read as many entries as a scan.
  if (
    stops.length <= 4 ||
    !stops.every((stop, i) => i === 0 || stops[i - 1]! <= stop)
  )
    return (lift, touchdown) => stops.find((stop) => lift <= stop && stop < touchdown);

  const first: (lift: number) => number = AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(
    stops.length,
    (i: number): number => stops[i]!,
  );
  return (lift, touchdown) => {
    const stop: number | undefined = stops[first(lift)];
    return stop !== undefined && lift <= stop && stop < touchdown
      ? stop
      : undefined;
  };
}
