import type { IAutoMovieVector3 } from "@automovie/interface";

// A chord between samples can cut through the hull at a corner. Keep
// the first and last tangent planes through the anchors, and move each
// shared joint outside both adjacent planes. The segment then lies in
// its exterior half-space by convexity, including between the joints.
export function externalRun(
  points: IAutoMovieVector3[], path: readonly IAutoMovieVector3[],
  ring: readonly IAutoMovieVector3[], sign: number, loose: boolean, missed: (
    reason: string,
  ) => void,
): void {
  const count: number = points.length - 1;
  const ringCount: number = ring.length;
  const ringX: Float64Array = new Float64Array(ringCount);
  const ringZ: Float64Array = new Float64Array(ringCount);
  for (let r: number = 0; r < ringCount; ++r) {
    const v: IAutoMovieVector3 = ring[r]!;
    ringX[r] = v.x;
    ringZ[r] = v.z;
  }
  const nxArr: Float64Array = new Float64Array(count);
  const nzArr: Float64Array = new Float64Array(count);
  const bounds: Float64Array = new Float64Array(count);
  let prevNx: number = Infinity;
  let prevNz: number = Infinity;
  let prevSupport: number = -Infinity;
  for (let i: number = 0; i < count; ++i) {
    let dx: number;
    let dz: number;
    if (count > 1 && i === 0) {
      dx = path[1]!.x - path[0]!.x;
      dz = path[1]!.z - path[0]!.z;
    } else if (count > 1 && i === count - 1) {
      const lastPath: number = path.length - 1;
      dx = path[lastPath]!.x - path[lastPath - 1]!.x;
      dz = path[lastPath]!.z - path[lastPath - 1]!.z;
    } else {
      dx = points[i + 1]!.x - points[i]!.x;
      dz = points[i + 1]!.z - points[i]!.z;
    }
    const rawX: number = sign * dz;
    const rawZ: number = -sign * dx;
    const ax: number = rawX < 0 ? -rawX : rawX;
    const az: number = rawZ < 0 ? -rawZ : rawZ;
    const max: number = ax > az ? ax : az;
    const len: number =
      max === 0
        ? 0
        : max > 1e-150 && max < 1e150
          ? Math.sqrt(rawX * rawX + rawZ * rawZ)
          : Math.hypot(rawX, rawZ);
    const nx: number = len === 0 ? 0 : rawX / len;
    const nz: number = len === 0 ? 0 : rawZ / len;
    let support: number;
    if (nx === prevNx && nz === prevNz) {
      support = prevSupport;
    } else {
      support = -Infinity;
      for (let r: number = 0; r < ringCount; ++r) {
        const proj: number = nx * ringX[r]! + nz * ringZ[r]!;
        if (proj > support) support = proj;
      }
      prevNx = nx;
      prevNz = nz;
      prevSupport = support;
    }
    nxArr[i] = nx;
    nzArr[i] = nz;
    bounds[i] = support;
  }
  if (count === 1) {
    // A single straight piece has no shared joint. Keep its direction
    // and length on the supporting line, and tell a lost free-run end.
    const nx: number = nxArr[0]!;
    const nz: number = nzArr[0]!;
    const p0: IAutoMovieVector3 = points[0]!;
    const p1: IAutoMovieVector3 = points[1]!;
    const rawLift: number = bounds[0]! - (nx * p0.x + nz * p0.z);
    const lift: number = rawLift > 0 ? rawLift : 0;
    if (loose && lift > 0)
      missed(`One straight bar that clears the part ends ${lift} m from the last contact. More segments end there.`);
    points[0] = { x: p0.x + nx * lift, y: p0.y, z: p0.z + nz * lift };
    points[1] = { x: p1.x + nx * lift, y: p1.y, z: p1.z + nz * lift };
    return;
  }
  for (let i: number = 1; i < count; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    const ax: number = nxArr[i - 1]!;
    const az: number = nzArr[i - 1]!;
    const bx: number = nxArr[i]!;
    const bz: number = nzArr[i]!;
    const s0: number = bounds[i - 1]! - (ax * p.x + az * p.z);
    const s1: number = bounds[i]! - (bx * p.x + bz * p.z);
    const shift: number = s0 > s1 ? s0 : s1;
    if (shift <= 0) continue;
    // Clipper2 4be4655694d7 CPP/Clipper2Lib/src/clipper.offset.cpp:258-270,
    // CPP/Tests/TestOffsets.cpp:378-395. Each unit normal projects their
    // sum to 1 + a.b. Use the larger of the two required offsets.
    const divisor: number = 1 + (ax * bx + az * bz);
    if (divisor <= 0) {
      missed(
        `Two bars that meet run back on each other and pass through the part by up to ${shift} m. More segments go round it.`,
      );
      continue;
    }
    const scale: number = shift / divisor;
    points[i] =
      { x: p.x + (ax + bx) * scale, y: p.y, z: p.z + (az + bz) * scale };
  }
}
