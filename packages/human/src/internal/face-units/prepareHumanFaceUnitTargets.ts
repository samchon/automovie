import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import { HUMAN_EYE_POCKET_OWNERS } from "../skin-rig/HUMAN_EYE_POCKET_OWNERS";
import type { IHumanFaceUnitTargetInput } from "./IHumanFaceUnitTargetInput";
import type { IHumanFaceUnitsBinding } from "./IHumanFaceUnitsBinding";
import { carryHumanFaceUnits } from "./carryHumanFaceUnits";
import { fanHumanFacePolygons } from "./fanHumanFacePolygons";
import { prepareHumanFaceUnitTransfer } from "./prepareHumanFaceUnitTransfer";

/**
 * Carry MakeHuman's 52 `faceunits01` targets from HM08 onto a prepared skin's
 * face (#5089) through the region bound to it (`prepareHumanFaceUnitRegion`):
 * each target's shifts are carried through the binding (`carryHumanFaceUnits`). With a harmonic oral field, the lining
 * follows the complete skin motion later in `prepareHumanJawTargets`.
 *
 * @param input Bound skin, eyelid coverage and optional channel selection.
 * @returns The carried targets, named by their sources.
 */
export function prepareHumanFaceUnitTargets(
  input: IHumanFaceUnitTargetInput,
): IAutoMovieMeshMorphTarget[] {
  const {
    region, followers, coincident, keep, coordinates, owners, influence,
  }: IHumanFaceUnitTargetInput = input;
  const { vertices }: IHumanFaceUnitsBinding = region.binding;
  // Blender 4.5.0 key.cc, key_evaluate_relative, uses shape-key masks
  // independently of joint weights.
  // The pocket of the eye stands still, and the lids keep what their own rig
  // leaves to the target.
  const pockets: ReadonlySet<number> = new Set(
    [...HUMAN_EYE_POCKET_OWNERS].map((name: string): number => owners.indexOf(name)),
  );
  const binding: IHumanFaceUnitsBinding = {
    ...region.binding,
    mobility: Float64Array.from(vertices, (v: number): number =>
      pockets.has(coordinates[3 * v]!) ? 0 : 1 - (influence?.get(v) ?? 0)),
  };
  return carryHumanFaceUnits(
    region.units,
    region.subdivision,
    binding,
    followers,
    prepareHumanFaceUnitTransfer(
      region.units.positions,
      region.laid,
      // Both diagonals of a quad, so that a mirrored face moves mirrored.
      [
        ...fanHumanFacePolygons(region.units),
        ...fanHumanFacePolygons(region.units, 1),
      ],
    ),
    coincident,
    undefined,
    keep,
  );
}
