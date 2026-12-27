import { adjacentFloat64 } from "../binary64/binary64Operations";
import type { ITraveller } from "./ITraveller";

/**
 * Exclude a common pace when even the two full stop intervals are apart.
 * The origin lies between the two translations on every axis. A rotating
 * solid keeps its full reach except on an axis that both rotations fix.
 */
export function missesPace(
  first: readonly ITraveller.IStop[],
  i: number,
  own: ITraveller.ISolid,
  second: readonly ITraveller.IStop[],
  j: number,
  other: ITraveller.ISolid,
  margin: number,
): boolean {
  const a: ITraveller.IStop = first[Math.max(0, i)]!;
  const b: ITraveller.IStop = second[Math.max(0, j)]!;
  const c: ITraveller.IStop = first[i + 1] ?? a;
  const d: ITraveller.IStop = second[j + 1] ?? b;
  for (let axis: number = 0; axis < 3; ++axis) {
    const key: "x" | "y" | "z" = AXES[axis]!;
    const apart: number = Math.max(
      Math.min(a.position[key], c.position[key]) - Math.max(b.position[key], d.position[key]),
      Math.min(b.position[key], d.position[key]) - Math.max(a.position[key], c.position[key]),
    );
    if (apart <= margin || apart > Number.MAX_VALUE) continue;
    const left: number = half(own, a, c, axis);
    if (left >= apart) continue;
    const width: number = left + half(other, b, d, axis);
    if (width >= apart) continue;
    const limit: number = adjacentFloat64(width, true) + margin;
    if (limit < Number.MAX_VALUE && adjacentFloat64(apart, false) > adjacentFloat64(limit, true))
      return true;
  }
  return false;
}

const AXES = ["x", "y", "z"] as const;

function half(
  solid: ITraveller.ISolid,
  first: ITraveller.IStop,
  last: ITraveller.IStop,
  axis: number,
): number {
  if (solid.source.kind === "sphere") {
    const { x, y, z } = solid.source.transform.position;
    if (x === 0 && y === 0 && z === 0) return solid.source.radius;
  }
  const u: "x" | "y" | "z" = AXES[(axis + 1) % 3]!;
  const v: "x" | "y" | "z" = AXES[(axis + 2) % 3]!;
  return first.rotation[u] === 0 && first.rotation[v] === 0 &&
    last.rotation[u] === 0 && last.rotation[v] === 0 ? solid.widths[axis]! : solid.reach;
}
