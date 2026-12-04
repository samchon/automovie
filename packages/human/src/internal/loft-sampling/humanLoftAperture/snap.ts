import type { AutoMovieVector3Tuple, IAutoMovieHumanLoftApertureConstruction } from "@automovie/interface";

import { project } from "./project";

export function snap(
  outline: IAutoMovieHumanLoftApertureConstruction.IOutline,
  p: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector3Tuple {
  const [u, v] = project(outline.lateral, outline.up, p);
  let best: number = Infinity;
  let target: [number, number] = [u, v];
  const points: [number, number][] = outline.points;
  for (
    let i: number = 0, j: number = points.length - 1;
    i < points.length;
    j = i++
  ) {
    const a: [number, number] = points[j]!;
    const c: [number, number] = points[i]!;
    const du: number = c[0] - a[0];
    const dv: number = c[1] - a[1];
    const l: number = du * du + dv * dv;
    const w: number =
      l > 0
        ? Math.min(1, Math.max(0, ((u - a[0]) * du + (v - a[1]) * dv) / l))
        : 0;
    const d: number = (a[0] + w * du - u) ** 2 + (a[1] + w * dv - v) ** 2;
    if (d < best) {
      best = d;
      target = [a[0] + w * du, a[1] + w * dv];
    }
  }
  const du: number = target[0] - u;
  const dv: number = target[1] - v;
  return [0, 1, 2].map(
    (k: number): number =>
      p[k]! + du * outline.lateral[k]! + dv * outline.up[k]!,
  ) as AutoMovieVector3Tuple;
}
