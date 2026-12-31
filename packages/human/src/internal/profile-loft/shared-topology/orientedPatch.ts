import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

function split(net: readonly AutoMovieVector3Tuple[], stride: number): [AutoMovieVector3Tuple[], AutoMovieVector3Tuple[]] {
  const lo: AutoMovieVector3Tuple[] = [];
  const hi: AutoMovieVector3Tuple[] = [];
  const half = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple => AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(a, b), 0.5);
  for (let j = 0; j < 4; ++j) {
    const a = j * (stride === 1 ? 4 : 1);
    const b = a + stride, c = b + stride, d = c + stride;
    const mid = half(net[b]!, net[c]!);
    lo[a] = net[a]!;
    lo[b] = half(net[a]!, net[b]!);
    lo[c] = half(lo[b]!, mid);
    hi[d] = net[d]!;
    hi[c] = half(net[c]!, net[d]!);
    hi[b] = half(mid, hi[c]!);
    lo[d] = half(lo[c]!, hi[b]!);
    hi[a] = lo[d]!;
  }
  return [lo, hi];
}

export function orientedPatch(net: readonly AutoMovieVector3Tuple[]): boolean {
  const axis: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(net[3]!, net[0]!), AutoMovieGeometrySolidVector.sub(net[12]!, net[0]!));
  return AutoMovieGeometrySolidVector.dot(axis, axis) > 0 && oriented(net, 6, axis);
}

function oriented(net: readonly AutoMovieVector3Tuple[], depth: number, axis: AutoMovieVector3Tuple): boolean {
  for (let i = 0; i < 16; ++i) {
    if (i % 4 === 3) continue;
    const cross = AutoMovieGeometrySolidVector.cross(axis, AutoMovieGeometrySolidVector.sub(net[i + 1]!, net[i]!));
    for (let j = 0; j < 12; ++j) {
      const a = net[j]!, b = net[j + 4]!;
      if (cross[0] * (b[0] - a[0]) + cross[1] * (b[1] - a[1]) + cross[2] * (b[2] - a[2]) > 0) continue;
      if (depth === 0) return false;
      for (const child of split(net, depth % 2 ? 4 : 1))
        if (!oriented(child, depth - 1, axis)) return false;
      return true;
    }
  }
  return true;
}
