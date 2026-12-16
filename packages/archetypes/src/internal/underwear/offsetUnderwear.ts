import type { IUnderwearShell } from "./IUnderwearShell";

/**
 * Move a fitted layer 2 mm along its area-weighted normals. The gap is a
 * design choice. Each update starts from the unoffset skin anchors. A draw
 * can reuse one buffer at least as long as the largest layer's XYZ array.
 */
export function offsetUnderwear(
  shell: IUnderwearShell,
  scratch?: Float64Array,
): void {
  const { positions: p, indices }: IUnderwearShell = shell;
  if (scratch !== undefined && scratch.length < p.length)
    throw new RangeError("Insufficient garment normal storage.");
  const normals: Float64Array = scratch === undefined
    ? new Float64Array(p.length)
    : scratch.fill(0, 0, p.length);
  for (let i = 0; i < indices.length; i += 3) {
    const a: number = indices[i]! * 3;
    const b: number = indices[i + 1]! * 3;
    const c: number = indices[i + 2]! * 3;
    const x: number = p[b]! - p[a]!;
    const y: number = p[b + 1]! - p[a + 1]!;
    const z: number = p[b + 2]! - p[a + 2]!;
    const u: number = p[c]! - p[a]!;
    const v: number = p[c + 1]! - p[a + 1]!;
    const w: number = p[c + 2]! - p[a + 2]!;
    const nx: number = y * w - z * v;
    const ny: number = z * u - x * w;
    const nz: number = x * v - y * u;
    for (let k = i; k < i + 3; ++k) {
      const j: number = indices[k]! * 3;
      normals[j]! += nx;
      normals[j + 1]! += ny;
      normals[j + 2]! += nz;
    }
  }
  for (let i = 0; i < p.length; i += 3) {
    const length: number = Math.hypot(normals[i]!, normals[i + 1]!, normals[i + 2]!);
    if (!Number.isFinite(length)) throw new Error("Nonfinite garment geometry.");
    if (length === 0) continue;
    const scale: number = 0.002 / length;
    for (let j = i; j < i + 3; ++j) p[j]! += normals[j]! * scale;
  }
}
