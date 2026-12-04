import type { AutoMovieMatrix3Tuple } from "@automovie/interface";

export function about(axis: 0 | 1 | 2, angle: number): AutoMovieMatrix3Tuple {
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  if (axis === 0)
    return [
      [1, 0, 0],
      [0, c, -s],
      [0, s, c],
    ];
  if (axis === 1)
    return [
      [c, 0, s],
      [0, 1, 0],
      [-s, 0, c],
    ];
  return [
    [c, -s, 0],
    [s, c, 0],
    [0, 0, 1],
  ];
}
