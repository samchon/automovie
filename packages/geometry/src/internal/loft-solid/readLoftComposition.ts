import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { blendLoftReadings } from "./blendLoftReadings";
import { boundLoftSolid } from "./boundLoftSolid";
import { readLoftSolid } from "./readLoftSolid";

/**
 * Read the signed distance of a composition at a point. Null means that the
 * point is outside by at least the limit.
 */
export function readLoftComposition(
  tree: ILoftComposition, x: number, y: number, z: number, limit: number = Infinity,
): ILoftComposition.IReading | null {
  if (tree.type === "part") {
    const px: number = tree.mirrored ? -x : x;
    if (
      limit > 0 &&
      tree.root !== null &&
      boundLoftSolid(tree.solid, 0, px, y, z) >= limit * limit
    )
      return null;
    const reading: ILoftSolidReading | null = readLoftSolid(
      tree,
      px,
      y,
      z,
      limit,
    );
    if (!reading || reading.distance >= limit) return null;
    if (tree.mirrored) reading.normal[0] *= -1;
    return {
      distance: reading.distance,
      hold: readHold(tree, reading),
      parts: [{ part: tree, weight: 1, reading }],
    };
  }
  const { radius, children } = tree;
  if (tree.type === "union") {
    let result: ILoftComposition.IReading | null = null;
    for (const child of children) {
      // Deep inside one child, another still matters where it is nearly as deep.
      const reach: number = Math.max(result ? result.distance : limit, 0) +
        radius;
      const other: ILoftComposition.IReading | null = readLoftComposition(
        child,
        x,
        y,
        z,
        reach,
      );
      if (other)
        result = result ? blendLoftReadings(result, other, radius) : other;
    }
    return result;
  }
  let result: ILoftComposition.IReading | null = readLoftComposition(
    children[0]!,
    x,
    y,
    z,
    limit,
  );
  for (const child of children.slice(1)) {
    if (!result) return null;
    const reach: number = radius - result.distance;
    if (reach <= 0) continue;
    const cut: ILoftComposition.IReading | null = readLoftComposition(
      child,
      x,
      y,
      z,
      reach,
    );
    if (cut)
      result =
        { ...negate(blendLoftReadings(negate(result), cut, radius, false)), hold: result.hold };
  }
  return result;
}

function negate(reading: ILoftComposition.IReading): ILoftComposition.IReading {
  return {
    distance: -reading.distance,
    hold: reading.hold,
    parts: reading.parts.map((entry) => ({ ...entry, weight: -entry.weight })),
  };
}

function readHold(
  { holds }: ILoftComposition.IPart,
  { vertices, shares }: ILoftSolidReading,
): number {
  return holds
    ? vertices.reduce((sum, v, i) => sum + shares[i]! * holds[v]!, 0)
    : 1;
}
