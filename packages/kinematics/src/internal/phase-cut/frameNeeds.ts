import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * The bodies that a frame reads, each with the moment at which it is read.
 *
 * The moment is -1 for a frame that is read while its statement holds. A frame that is
 * held from another moment needs its bodies there alone.
 */
export function frameNeeds(
  frame: IAutoMovieResolvedFrame,
  held: number = -1,
): readonly (readonly [body: number, moment: number])[] {
  if (frame.type !== "derived")
    return frame.body < 0 ? [] : [[frame.body, held]];
  const at: number = frame.rule.type === "held" ? frame.moment : held;
  return [
    ...frame.of.flatMap((one: IAutoMovieResolvedFrame) => frameNeeds(one, at)),
    ...[...frame.bodies].map((body: number): readonly [number, number] => [body, at]),
  ];
}
