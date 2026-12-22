import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { boundLoftSolid } from "./boundLoftSolid";
import { readLoftSolid } from "./readLoftSolid";

/**
 * Read the signed distance of a composition at a point.
 *
 * Children blend by the compact cubic smooth minimum. It leaves a child exact
 * wherever the others are farther by the radius or more. Null means that the
 * point is outside by at least the limit.
 */
export function readLoftComposition(
  tree: ILoftComposition, x: number, y: number, z: number, limit: number = Infinity,
): ILoftComposition.IReading | null {
  if (tree.type === "part") {
    const px: number = tree.mirrored ? -x : x;
    if (boundLoftSolid(tree.solid, 0, px, y, z) >= limit * limit && limit > 0) return null;
    const reading: ILoftSolidReading = readLoftSolid(tree.solid, px, y, z);
    if (reading.distance >= limit) return null;
    if (tree.mirrored) reading.normal[0] *= -1;
    return { distance: reading.distance, parts: [{ part: tree, weight: 1, reading }] };
  }
  const { radius, children } = tree;
  if (tree.type === "union") {
    let result: ILoftComposition.IReading | null = null;
    for (const child of children) {
      // Deep inside one child, another still matters where it is nearly as deep.
      const reach: number = Math.max(result ? result.distance : limit, 0) + radius;
      const other: ILoftComposition.IReading | null = readLoftComposition(child, x, y, z, reach);
      if (other) result = result ? blend(result, other, radius) : other;
    }
    return result;
  }
  let result: ILoftComposition.IReading | null = readLoftComposition(children[0]!, x, y, z, limit);
  for (const child of children.slice(1)) {
    if (!result) return null;
    const reach: number = radius - result.distance;
    if (reach <= 0) continue;
    const cut: ILoftComposition.IReading | null = readLoftComposition(child, x, y, z, reach);
    if (cut) result = negate(blend(negate(result), cut, radius));
  }
  return result;
}

function blend(
  a: ILoftComposition.IReading, b: ILoftComposition.IReading, radius: number,
): ILoftComposition.IReading {
  const [low, high] = a.distance <= b.distance ? [a, b] : [b, a];
  const overlap: number = radius - (high.distance - low.distance);
  if (overlap <= 0) return low;
  const h: number = overlap / radius;
  const share: number = h * h / 2;
  return {
    distance: low.distance - h * h * h * radius / 6,
    parts: [...scale(low, 1 - share), ...scale(high, share)],
  };
}

function scale(reading: ILoftComposition.IReading, by: number): ILoftComposition.IReading["parts"] {
  return reading.parts.map((entry) => ({ ...entry, weight: entry.weight * by }));
}

function negate(reading: ILoftComposition.IReading): ILoftComposition.IReading {
  return { distance: -reading.distance, parts: scale(reading, -1) };
}
