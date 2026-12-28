import type { IAutoMovieModelConstraint } from "@automovie/interface";

/** The distance between the first and last bristles fits the length of the cushion. */
export function paddleColumnFit(
  cushion: number,
  field: readonly number[],
): IAutoMovieModelConstraint<"headLength" | "bristleSpacing"> {
  const longest = field.reduce((most, count) => Math.max(most, count), 0);
  return {
    terms: { headLength: cushion, bristleSpacing: 1 - longest },
    minimum: 0,
    reason: "The longest column of bristles stands on the cushion.",
  };
}
