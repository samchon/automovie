import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftGapSkin } from "../loft-solid/ILoftGapSkin";
import { blendLoftReadings } from "../loft-solid/blendLoftReadings";
import { cutLoftReading } from "../loft-solid/cutLoftReading";
import { measureLoftGap } from "../loft-solid/measureLoftGap";
import { prepareLoftGapSkin } from "../loft-solid/prepareLoftGapSkin";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import type { ILoftStand } from "./ILoftStand";
import { readLoftSkinValue } from "./readLoftSkinValue";
import { walkOnStand } from "./walkOnStand";

/**
 * Read a composition at a point by walking on the parts near it.
 *
 * The parts join as in `readLoftComposition`. Only the closest place of a part is
 * walked to from a known cell instead of searched, and a part that is not named is far.
 *
 * @param program Neighbour slots in the order of the composition, including each cut's first operand.
 */
export function walkLoftComposition(
  program: ILoftSkinNet.IWalk, parts: readonly INear[], radii: readonly number[], x: number, y: number, z: number,
): ILoftComposition.IReading {
  if (typeof program === "number") {
    const near = parts[program]!;
    const place = walkOnStand(near.stand, near.place.cell, x, y, z);
    near.place = place;
    return {
      distance: place.distance,
      hold: readLoftSkinValue(near.stand.part.holds, place, near.hold),
      fold: readLoftSkinValue(near.stand.part.folds, place, near.fold),
      parts: [{ part: near.stand.part, weight: 1, reading: place }],
    };
  }
  const { type, children, cut } = program;
  const radius = radii[program.radius]!;
  const read = (i: number): ILoftComposition.IReading => walkLoftComposition(
    children[i]!,
    parts,
    radii,
    x,
    y,
    z,
  );
  // Without its first operand a cut lies deep inside that operand.
  let result: ILoftComposition.IReading = cut
    ? { distance: -Infinity, hold: 1, fold: 0, parts: [] }
    : read(0);
  if (type === "difference") {
    for (let i = cut ? 0 : 1; i < children.length; ++i)
      result = cutLoftReading(result, read(i), radius);
    return result;
  }
  let whole: ILoftGapSkin = prepareLoftGapSkin(result);
  const joined: ILoftGapSkin[] = [whole];
  let nearest: number = result.distance;
  for (let i = 1; i < children.length; ++i) {
    const other = read(i);
    const skin = prepareLoftGapSkin(other);
    nearest = Math.min(nearest, other.distance);
    result = blendLoftReadings(result, other, radius, true, whole, skin, measureLoftGap(joined, skin, true, nearest));
    if (result !== whole.reading)
      whole = result === other ? skin : { reading: result, cell: Math.min(whole.cell, skin.cell), slope: null };
    joined.push(skin);
  }
  return result;
}

/** A part near a point. */
interface INear {
  readonly stand: ILoftStand;
  /** Saved share and inverse fold radius for fields absent from the target. */
  readonly hold: number;
  readonly fold: number;
  /** Cell from which the closest place is walked to. It moves on with each reading. */
  place: ILoftPlace;
}
