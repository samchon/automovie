import type { IAutoMovieVector3 } from "@automovie/interface";

import { add, addScaled, dot, normalize, subtract } from "../vectors/vector3";

// A chord between samples can cut through the hull at a corner. Keep
// the first and last tangent planes through the anchors, and move each
// shared joint outside both adjacent planes. The segment then lies in
// its exterior half-space by convexity, including between the joints.
export function externalRun(
  points: IAutoMovieVector3[], path: readonly IAutoMovieVector3[],
  ring: readonly IAutoMovieVector3[], sign: number, loose: boolean,
): void {
  const count: number = points.length - 1;
  const normals: IAutoMovieVector3[] = [];
  const bounds: number[] = [];
  for (let i: number = 0; i < count; ++i) {
    const d: IAutoMovieVector3 = count > 1 && i === 0
      ? subtract(path[1]!, path[0]!)
      : count > 1 && i === count - 1
        ? subtract(path[path.length - 1]!, path[path.length - 2]!)
        : subtract(points[i + 1]!, points[i]!);
    const n: IAutoMovieVector3 = normalize({ x: sign * d.z, y: 0, z: -sign * d.x });
    let support: number = -Infinity;
    for (const vertex of ring) support = Math.max(support, dot(n, vertex));
    normals.push(n);
    bounds.push(support);
  }
  if (count === 1) {
    // A single straight piece has no shared joint. Keep its direction
    // and length on the supporting line, or refuse a lost free-run end.
    const n: IAutoMovieVector3 = normals[0]!;
    const lift: number = Math.max(0, bounds[0]! - dot(n, points[0]!));
    if (loose && lift > 0) throw new RangeError("Add strap segments to preserve the last contact");
    points[0] = addScaled(points[0]!, n, lift);
    points[1] = addScaled(points[1]!, n, lift);
    return;
  }
  for (let i: number = 1; i < count; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    const a: IAutoMovieVector3 = normals[i - 1]!;
    const b: IAutoMovieVector3 = normals[i]!;
    const shift: number = Math.max(bounds[i - 1]! - dot(a, p), bounds[i]! - dot(b, p));
    if (shift <= 0) continue;
    // Clipper2 4be4655694d7 CPP/Clipper2Lib/src/clipper.offset.cpp:258-270,
    // CPP/Tests/TestOffsets.cpp:378-395. Each unit normal projects their
    // sum to 1 + a.b. Use the larger of the two required offsets.
    const divisor: number = 1 + dot(a, b);
    if (!(divisor > 0)) throw new RangeError("Add strap segments to separate opposing supports");
    points[i] = addScaled(p, add(a, b), shift / divisor);
  }
}
