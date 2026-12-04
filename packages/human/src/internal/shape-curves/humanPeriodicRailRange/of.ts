import { AutoMovieEnginePeriodicCubic } from "@automovie/engine";

export function of(
  values: readonly number[],
): readonly [number, number] {
  if (values.length < 3)
    throw new Error("periodic rail needs at least three controls");
  return AutoMovieEnginePeriodicCubic.create(values).range();
}
