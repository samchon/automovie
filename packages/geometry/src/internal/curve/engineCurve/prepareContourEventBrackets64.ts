import type { IAutoMovieContourLoft64 } from "@automovie/interface";

/**
 * Index contour events by the two sections that bracket them.
 *
 * @returns A reader of the event ordinals between two section coordinates in
 *   millimetres, in declared order.
 */
export function prepareContourEventBrackets64(
  events: readonly IAutoMovieContourLoft64.IEvent[],
): (beforeMm: number, afterMm: number) => readonly number[] {
  const brackets: Map<number, Map<number, number[]>> = new Map();
  for (let i: number = 0; i < events.length; ++i) {
    const { beforeMm, afterMm }: IAutoMovieContourLoft64.IEvent = events[i]!;
    let above: Map<number, number[]> | undefined = brackets.get(beforeMm);
    if (above === undefined) {
      above = new Map();
      brackets.set(beforeMm, above);
    }
    const ordinals: number[] | undefined = above.get(afterMm);
    if (ordinals === undefined) above.set(afterMm, [i]);
    else ordinals.push(i);
  }
  return (beforeMm: number, afterMm: number): readonly number[] =>
    brackets.get(beforeMm)?.get(afterMm) ?? [];
}
