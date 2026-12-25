import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import type { ILoftWindingEvidence } from "./ILoftWindingEvidence";
import { blendLoftReadings } from "./blendLoftReadings";
import { boundLoftSolid } from "./boundLoftSolid";
import { enterLoftFrame } from "./enterLoftFrame";
import { readLoftSolid } from "./readLoftSolid";
import { turnLoftFrame } from "./turnLoftFrame";

/**
 * Read the signed distance of a composition at a point. Null means that the
 * point is outside by at least the limit.
 */
export function readLoftComposition(
  tree: ILoftComposition,
  x: number,
  y: number,
  z: number,
  limit: number = Infinity,
  windingEvidence?: Map<ILoftComposition.IPart, ILoftWindingEvidence>,
): ILoftComposition.IReading | null {
  const windSlot: Float64Array | undefined =
    windingEvidence !== undefined ? new Float64Array(1) : undefined;
  return readNode(tree, x, y, z, limit, windingEvidence, windSlot);
}

function readNode(
  tree: ILoftComposition,
  x: number,
  y: number,
  z: number,
  limit: number,
  windingEvidence: Map<ILoftComposition.IPart, ILoftWindingEvidence> | undefined,
  windSlot: Float64Array | undefined,
): ILoftComposition.IReading | null {
  if (tree.type === "part") {
    const [px, py, pz] = enterLoftFrame(tree.frame, x, y, z);
    if (limit > 0 && tree.root !== null && boundLoftSolid(tree.solid, 0, px, py, pz) >= limit * limit) return null;
    if (windSlot !== undefined) windSlot[0] = NaN;
    const reading: ILoftSolidReading | null = readLoftSolid(tree, px, py, pz, limit, windSlot);
    if (windingEvidence !== undefined && windSlot !== undefined && !Number.isNaN(windSlot[0]!)) {
      windingEvidence.set(tree, {
        solid: tree.solid,
        root: tree.root,
        middle: tree.middle,
        leaves: tree.leaves,
        reach: tree.reach,
        x: px,
        y: py,
        z: pz,
        turns: windSlot[0]!,
      });
    }
    if (!reading || reading.distance >= limit) return null;
    reading.normal = turnLoftFrame(tree.frame, ...reading.normal);
    return { distance: reading.distance, hold: readShare(tree.holds, reading, 1), fold: readShare(tree.folds, reading, 0), parts: [{ part: tree, weight: 1, reading }] };
  }
  const { radius, children } = tree;
  if (tree.type === "union") {
    let result: ILoftComposition.IReading | null = null;
    for (const child of children) {
      // Deep inside one child, another still matters where it is nearly as deep.
      const reach: number = Math.max(result ? result.distance : limit, 0) + radius;
      const other: ILoftComposition.IReading | null = readNode(child, x, y, z, reach, windingEvidence, windSlot);
      if (other) result = result ? blendLoftReadings(result, other, radius) : other;
    }
    return result;
  }
  let result: ILoftComposition.IReading | null = readNode(children[0]!, x, y, z, limit, windingEvidence, windSlot);
  for (const child of children.slice(1)) {
    if (!result) return null;
    const reach: number = radius - result.distance;
    if (reach <= 0) continue;
    const cut: ILoftComposition.IReading | null = readNode(child, x, y, z, reach, windingEvidence, windSlot);
    if (cut) result = { ...negate(blendLoftReadings(negate(result), cut, radius, false)), hold: result.hold };
  }
  return result;
}

function negate(reading: ILoftComposition.IReading): ILoftComposition.IReading {
  return {
    distance: -reading.distance,
    hold: reading.hold,
    fold: reading.fold,
    parts: reading.parts.map((entry) => ({ ...entry, weight: -entry.weight })),
  };
}

/** Value of a skin at the closest place, or the other one if the skin has none. */
function readShare(values: Float64Array | undefined, { vertices, shares }: ILoftSolidReading, without: number): number {
  return values ? vertices.reduce((sum, v, i) => sum + shares[i]! * values[v]!, 0) : without;
}
