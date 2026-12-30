import type { IAutoMovieVector2 } from "@automovie/interface";

/**
 * Greatest distance along `Y` between drawn points and the cubic on which they should lie.
 *
 * @param control Four points between which `X` runs only one way.
 */
export function strayFromCubic(
  control: readonly [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2],
  points: readonly IAutoMovieVector2[],
): number {
  const at = (axis: "x" | "y", t: number): number => {
    const [a, b, c, d] = control.map((point) => point[axis]) as [number, number, number, number];
    const s: number = 1 - t;
    return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * d;
  };
  const rising: boolean = control[3].x > control[0].x;
  return Math.max(...points.map(({ x, y }): number => {
    let [low, high]: [number, number] = [0, 1];
    for (let i: number = 0; i < 60; ++i) {
      const middle: number = (low + high) / 2;
      if (at("x", middle) < x === rising) low = middle;
      else high = middle;
    }
    return Math.abs(at("y", (low + high) / 2) - y);
  }));
}
