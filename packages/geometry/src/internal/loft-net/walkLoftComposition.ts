import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import { blendLoftReadings } from "../loft-solid/blendLoftReadings";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftStand } from "./ILoftStand";
import { walkOnStand } from "./walkOnStand";

/** A part near a point. */
interface INear {
  readonly stand: ILoftStand;
  /** Share that its skin keeps in a join there, and one over the widest round that its folds allow. */
  readonly hold: number;
  readonly fold: number;
  /** Cell from which the closest place is walked to. It moves on with each reading. */
  cell: number;
}

/**
 * Read a composition at a point by walking on the parts near it.
 *
 * The parts join as in `readLoftComposition`. Only the closest place of a part is
 * walked to from a known cell instead of searched, and a part that is not named is far.
 *
 * @returns Null where no part is near.
 */
export function walkLoftComposition(
  tree: ILoftComposition, parts: ReadonlyMap<ILoftComposition.IPart, INear>, x: number, y: number, z: number,
): ILoftComposition.IReading | null {
  if (tree.type === "part") {
    const near: INear | undefined = parts.get(tree);
    if (!near) return null;
    const place: ILoftPlace = walkOnStand(near.stand, near.cell, x, y, z);
    near.cell = place.cell;
    return {
      distance: place.distance, hold: near.hold, fold: near.fold,
      parts: [{ part: tree, weight: 1, reading: place }],
    };
  }
  const { type, radius, children } = tree;
  let result: ILoftComposition.IReading | null = walkLoftComposition(children[0]!, parts, x, y, z);
  if (type === "difference") {
    for (let i: number = 1; i < children.length; ++i) {
      const cut: ILoftComposition.IReading | null = walkLoftComposition(children[i]!, parts, x, y, z);
      if (!cut) continue;
      // Beside a cut whose body is not near, the point lies deep in that body, and the cut alone shapes the skin.
      if (!result) result = { ...negate(cut), hold: 1 };
      else if (cut.distance < radius - result.distance)
        result = { ...negate(blendLoftReadings(negate(result), cut, radius, false)), hold: result.hold };
    }
    return result;
  }
  for (let i: number = 1; i < children.length; ++i) {
    const other: ILoftComposition.IReading | null = walkLoftComposition(children[i]!, parts, x, y, z);
    if (other) result = result ? blendLoftReadings(result, other, radius) : other;
  }
  return result;
}

function negate(reading: ILoftComposition.IReading): ILoftComposition.IReading {
  return {
    ...reading,
    distance: -reading.distance,
    parts: reading.parts.map((entry) => ({ ...entry, weight: -entry.weight })),
  };
}
