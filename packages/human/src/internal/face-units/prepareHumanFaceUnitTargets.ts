import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import { humanEyelidPortBand } from "../head/eyelid-port/humanEyelidPortBand";
import { smoothstep5 } from "../skin-rig/smoothstep5";
import type { IHumanFaceUnitTargetInput } from "./IHumanFaceUnitTargetInput";
import type { IHumanFaceUnitsBinding } from "./IHumanFaceUnitsBinding";
import { carryHumanFaceUnits } from "./carryHumanFaceUnits";

/**
 * Carry MakeHuman's 52 `faceunits01` and 15 `visemes02` targets from HM08 onto
 * a prepared skin's face (#5089) through the region bound to it
 * (`prepareHumanFaceUnitRegion`): each target's shifts are carried through the
 * binding (`carryHumanFaceUnits`). With a harmonic oral field, the lining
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
  // Blender 4.5 key_evaluate_relative uses shape-key masks independently
  // of joint weights. See docs/sources/mpfb2-face-target-transfer.md.
  // The eyelid strip owns both rims, including vertices in the host
  // chart. Beyond it the harmonic cover gives the complementary share.
  const pocket: Set<number> = new Set();
  const spans: Map<number, [number, number]> = new Map();
  for (const name of ["eye.pocket", "eye.pocket.mirror"]) {
    const owner: number = owners.indexOf(name);
    if (owner >= 0) pocket.add(owner);
    const band: number = owners.indexOf(humanEyelidPortBand(name));
    if (band >= 0) spans.set(band, [Infinity, -Infinity]);
  }
  let binding: IHumanFaceUnitsBinding = region.binding;
  if (pocket.size || influence?.size || owners.includes("eye.left") || owners.includes("eye.right")) {
    // Unbound ports have no indexed cover. Their equally spaced interior
    // stations start at L / rows and end at L - L / rows. The quintic
    // joins the host and pocket with two vanishing derivatives.
    if (spans.size)
      for (const v of vertices) {
        const range: [number, number] | undefined = spans.get(
          coordinates[3 * v]!,
        );
        if (range === undefined || influence?.has(v)) continue;
        const station: number = coordinates[3 * v + 1]!;
        range[0] = Math.min(range[0], station);
        range[1] = Math.max(range[1], station);
      }
    const mobility: Float64Array = Float64Array.from(
      vertices,
      (v: number): number => {
        const owner: number = coordinates[3 * v]!;
        if (pocket.has(owner)) return 0;
        const bound: number | undefined = influence?.get(v);
        if (bound !== undefined) return 1 - bound;
        // The generated chart continues behind the shelf. Only its indexed
        // outer rows can take a complementary share of donor motion.
        const ownerName: string = owners[owner]!;
        if (ownerName === "eye.left" || ownerName === "eye.right") return 0;
        const range: [number, number] | undefined = spans.get(owner);
        if (range === undefined) return 1;
        return 1 - smoothstep5(coordinates[3 * v + 1]! / (range[0] + range[1]));
      },
    );
    binding = { ...binding, mobility };
  }
  return carryHumanFaceUnits(
    region.units,
    region.subdivision,
    binding,
    followers,
    region.spline,
    coincident,
    undefined,
    keep,
  );
}
