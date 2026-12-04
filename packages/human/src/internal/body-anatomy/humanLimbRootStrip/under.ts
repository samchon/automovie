import type { AutoMovieVector3Tuple, IAutoMovieHumanLimbRootStrip } from "@automovie/interface";

export function under(
  centre: AutoMovieVector3Tuple,
  ring: readonly IAutoMovieHumanLimbRootStrip.IJet[],
  toward: AutoMovieVector3Tuple,
): IAutoMovieHumanLimbRootStrip.IJet {
  const dx: number = toward[0] - centre[0];
  const dz: number = toward[2] - centre[2];
  const l: number = Math.hypot(dx, dz) || 1;
  const ux: number = dx / l;
  const uz: number = dz / l;
  const n: number = ring.length;
  function mix(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    f: number,
  ): AutoMovieVector3Tuple {
    return [
      a[0] + f * (b[0] - a[0]),
      a[1] + f * (b[1] - a[1]),
      a[2] + f * (b[2] - a[2]),
    ];
  }
  let best: number = -1;
  let found: IAutoMovieHumanLimbRootStrip.IJet = ring[0]!;

  for (let i: number = 0; i < n; i++) {
    const a: IAutoMovieHumanLimbRootStrip.IJet = ring[i]!;
    const b: IAutoMovieHumanLimbRootStrip.IJet = ring[(i + 1) % n]!;
    const p: AutoMovieVector3Tuple = a.point;
    const ex: number = b.point[0] - p[0];
    const ez: number = b.point[2] - p[2];
    const den: number = ux * ez - uz * ex;

    if (Math.abs(den) < 1e-12) continue;

    const r: number =
      ((p[0] - centre[0]) * ez - (p[2] - centre[2]) * ex) / den;
    const f: number =
      ((p[0] - centre[0]) * uz - (p[2] - centre[2]) * ux) / den;

    if (r > 0 && f >= 0 && f <= 1 && r > best) {
      best = r;
      found = {
        point: mix(a.point, b.point, f),
        first: mix(a.first, b.first, f),
        second: mix(a.second, b.second, f),
      };
    }
  }

  return found;
}
