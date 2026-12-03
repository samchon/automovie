import type { IHumanStrokeClock } from "./IHumanStrokeClock";

/*
 * Cycle boundaries and the seconds they rest at inside a cycle. The
 * back-and-forth swing also rests at its turn.
 */
export function humanStrokeStops(
  clock: IHumanStrokeClock,
  rests: readonly number[] = [0.5],
): number[] {
  return clock.bounds.flatMap((start: number, i: number): number[] => {
    const end: number | undefined = clock.bounds[i + 1];
    return end === undefined
      ? [start]
      : [
          start,
          ...rests.map((u: number): number => start + (end - start) * u),
        ];
  });
}
