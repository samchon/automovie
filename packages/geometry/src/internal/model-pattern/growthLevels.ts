import type { IAutoMovieModelShapePattern } from "@automovie/interface";

/** The levels of a growth, written out where each is a smaller one of the first. */
export function growthLevels(
  levels: IAutoMovieModelShapePattern.IGrowth["levels"],
): readonly IAutoMovieModelShapePattern.ILimb[] {
  if (!("limb" in levels)) return levels;
  const { limb: { bears, goesOn, ...limb }, length, radius, end } = levels;
  if (
    length <= 0 ||
    length >= 1 ||
    radius <= 0 ||
    end <= 0 ||
    limb.length < end
  )
    throw new RangeError("Similar limbs shrink by a ratio between 0 and 1 to an end no longer than the first");
  const lengths: number[] = [];
  // A length that no longer shrinks has reached the smallest number there is.
  for (
    let at: number = limb.length;
    at >= end && at !== lengths.at(-1);
    at *= length
  )
    lengths.push(at);
  return lengths.map(
    (at: number, i: number): IAutoMovieModelShapePattern.ILimb => ({
      ...limb,
      length: at,
      radius: i ? radius : limb.radius,
      // The last level bears nothing and ends.
      ...(i + 1 < lengths.length && { ...(bears && { bears }), ...(goesOn && { goesOn }) }),
    }),
  );
}
