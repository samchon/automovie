import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A hooked trace or strap hanging slack between its two world ends: `count`
 * points on a parabola whose middle hangs `sag` metres below the chord, an
 * authored look rather than a cable simulation.
 * Parameter from: The end on the horse, world metres.
 * Parameter to: The end on the vehicle or bar, world metres.
 * Parameter sag: The middle's drop below the chord, metres.
 * Parameter count: The points laid, ends included, at least three.
 * Returns: The points in order.
 */
export function prepareSlackEquineHarness(
  sag: number,
  count: number,
): (from: IAutoMovieVector3, to: IAutoMovieVector3) => IAutoMovieVector3[] {
  const shape = Array.from({ length: count }, (_: unknown, k: number) => {
    const u: number = k / (count - 1);
    return { u, drop: { x: 0, y: -4 * sag * u * (1 - u), z: 0 } };
  });
  return (from: IAutoMovieVector3, to: IAutoMovieVector3): IAutoMovieVector3[] => {
    const line = AutoMovieEngineVector3.prepareLerp(from, to);
    return shape.map(({ u, drop }) =>
      AutoMovieEngineVector3.add(line(u), drop),
    );
  };
}
