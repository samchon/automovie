import type {
  IAutoMovieMotionHumanTether,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

export function readTether(
  from: Vector,
  to: Vector,
  length: number,
): IAutoMovieMotionHumanTether.ISpan | null {
  const dx = to.x - from.x;
  const v = to.y - from.y;
  const dz = to.z - from.z;
  const h = Math.hypot(dx, dz);
  const distance = Math.hypot(h, v);
  if (!Number.isFinite(distance) || !Number.isFinite(length) || length < 0)
    return null;
  const points: Vector[] = [{ ...from }];
  if (length > distance) {
    if (length > 100 * h) {
      const dy = (v - Math.sqrt((length - h) * (length + h))) / 2;
      const share = dy / (2 * dy - v);
      points.push({
        x: from.x + dx * share,
        y: from.y + dy,
        z: from.z + dz * share,
      });
    } else {
      const scale = flatness(h, v, length);
      if (scale === null) return null;
      const trough = (h - Math.log((length + v) / (length - v)) * scale) / 2;
      const offset = Math.cosh(trough / scale);
      const slices = 28;
      for (let i = 1; i < slices; i++) {
        const u = i / slices;
        const dy = scale * (Math.cosh((u * h - trough) / scale) - offset);
        points.push({ x: from.x + dx * u, y: from.y + dy, z: from.z + dz * u });
      }
    }
    if (points.some(({ x, y, z }) => ![x, y, z].every(Number.isFinite)))
      return null;
  }
  points.push({ ...to });
  return {
    from: { ...from },
    to: { ...to },
    length,
    taut: distance >= length,
    points,
  };
}

// MuJoCo da8449a1, engine_vis_visualize.c:4166-4316 and engine_init.c:156.
// Use its dimensionless catenary residual and line search, with world Y up.
// Preserve both endpoint samples exactly and refuse a failed solve.
function flatness(h: number, v: number, length: number): number | null {
  const intercept = 1 /
    Math.sqrt(Math.sqrt((length - v) * (length + v)) / h - 1);
  let b = intercept / Math.sqrt(24);
  for (let i = 0; i < 50; i++) {
    const a = 0.5 / b;
    const sinh = Math.sinh(a);
    const base = 2 * b * sinh - 1;
    const root = Math.sqrt(base);
    const residual = 1 / root - intercept;
    if (Math.abs(residual) < 1e-9) return b * h;
    let step = -residual * base * root / (a * Math.cosh(a) - sinh);
    for (let j = 0; j < 10; j++) {
      const next = b + step;
      if (next > 0 && Math.abs(1 / Math.sqrt(2 * next * Math.sinh(0.5 / next) - 1) - intercept) <
          Math.abs(residual)) break;
      step *= 0.5;
    }
    b += step;
  }
  return null;
}
