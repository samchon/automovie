import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import { humanEyelidPortBand } from "../head/eyelid-port/humanEyelidPortBand";
import { smoothstep5 } from "../skin-rig/smoothstep5";
import type { IHumanFaceUnitTargetInput } from "./IHumanFaceUnitTargetInput";
import type { IHumanFaceUnitsBinding } from "./IHumanFaceUnitsBinding";
import { carryHumanFaceUnits } from "./carryHumanFaceUnits";
import { fanHumanFacePolygons } from "./fanHumanFacePolygons";
import { prepareHumanFaceUnitTransfer } from "./prepareHumanFaceUnitTransfer";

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
  // Blender 4.5.0 key.cc, key_evaluate_relative, uses shape-key masks
  // independently of joint weights.
  // The eyelid strip owns both rims, including vertices in the host
  // chart. Beyond it the harmonic cover gives the complementary share.
  const ownerCount: number = owners.length;
  // 0 = normal (mobility 1), 1 = zero-mobility (pocket / eye globe), 2 = band
  const ownerKind: Uint8Array = new Uint8Array(ownerCount);
  const bandMin: Float64Array = new Float64Array(ownerCount).fill(Infinity);
  const bandMax: Float64Array = new Float64Array(ownerCount).fill(-Infinity);
  let hasPocketOrEye: boolean = false;
  let hasBand: boolean = false;
  for (const name of ["eye.pocket", "eye.pocket.mirror"]) {
    const owner: number = owners.indexOf(name);
    if (owner >= 0) {
      ownerKind[owner] = 1;
      hasPocketOrEye = true;
    }
    const band: number = owners.indexOf(humanEyelidPortBand(name));
    if (band >= 0) {
      ownerKind[band] = 2;
      hasBand = true;
    }
  }
  const leftEyeOwner: number = owners.indexOf("eye.left");
  if (leftEyeOwner >= 0) {
    ownerKind[leftEyeOwner] = 1;
    hasPocketOrEye = true;
  }
  const rightEyeOwner: number = owners.indexOf("eye.right");
  if (rightEyeOwner >= 0) {
    ownerKind[rightEyeOwner] = 1;
    hasPocketOrEye = true;
  }
  const hasInfluence: boolean = influence !== undefined && influence.size > 0;
  let binding: IHumanFaceUnitsBinding = region.binding;
  if (hasPocketOrEye || hasInfluence) {
    const vCount: number = vertices.length;
    // Unbound ports have no indexed cover. Their equally spaced interior
    // stations start at L / rows and end at L - L / rows. The quintic
    // joins the host and pocket with two vanishing derivatives.
    if (hasBand) {
      for (let i: number = 0; i < vCount; ++i) {
        const v: number = vertices[i]!;
        const owner: number = coordinates[3 * v]!;
        if (ownerKind[owner] !== 2) continue;
        if (hasInfluence && influence!.has(v)) continue;
        const station: number = coordinates[3 * v + 1]!;
        if (station < bandMin[owner]!) bandMin[owner] = station;
        if (station > bandMax[owner]!) bandMax[owner] = station;
      }
    }
    const bandDenom: Float64Array = new Float64Array(ownerCount);
    if (hasBand) {
      for (let o: number = 0; o < ownerCount; ++o) {
        if (ownerKind[o] === 2) bandDenom[o] = bandMin[o]! + bandMax[o]!;
      }
    }
    const mobility: Float64Array = new Float64Array(vCount);
    for (let i: number = 0; i < vCount; ++i) {
      const v: number = vertices[i]!;
      const cOff: number = 3 * v;
      const owner: number = coordinates[cOff]!;
      const kind: number = ownerKind[owner]!;
      if (
        kind === 1 &&
        (owners[owner] === "eye.pocket" ||
        owners[owner] === "eye.pocket.mirror")
      ) {
        mobility[i] = 0;
        continue;
      }
      if (hasInfluence) {
        const bound: number | undefined = influence!.get(v);
        if (bound !== undefined) {
          mobility[i] = 1 - bound;
          continue;
        }
      }
      // The generated chart continues behind the shelf. Only its indexed
      // outer rows can take a complementary share of donor motion.
      if (kind === 1) {
        mobility[i] = 0;
      } else if (kind === 2) {
        mobility[i] =
          1 - smoothstep5(coordinates[cOff + 1]! / bandDenom[owner]!);
      } else {
        mobility[i] = 1;
      }
    }
    binding = { ...binding, mobility };
  }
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
