import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { boundHumanPatchDeviation } from "./boundHumanPatchDeviation";
import { orientedPatch } from "./orientedPatch";
import { prepareProjectedHumanPatches } from "./prepareProjectedHumanPatches";

/**
 * Reconstruct the interpolatory strip on the extracted points. A rail
 * has one derivative, computed once for both longitudinal neighbours.
 * The circumferential derivative of those handles then gives the same
 * twist from all four patches meeting at a site.
 */
export function certifyProjectedJoin(
  rows: readonly (readonly AutoMovieVector3Tuple[])[],
  toleranceMm: number = 1000 * HUMAN_SKIN_ACCURACY,
  meridians?: readonly (readonly AutoMovieVector3Tuple[])[],
  normals?: readonly (readonly (AutoMovieVector3Tuple | undefined)[])[],
):
  { count: number; row: number; column: number; bound: number } | undefined {
  const last: number = rows[0]!.length - 1;
  // A rectangular atlas cannot certify an unequal ring transition.
  // Such transitions have their own ordered annular triangulation.
  const unmatched: number = rows.findIndex((line) => line.length !== last + 1);
  if (unmatched >= 0) return { count: 1, row: 0, column: unmatched, bound: Infinity };
  const patch = prepareProjectedHumanPatches(rows, meridians, normals);
  let orientation: number = 0;
  let failure: { count: number; row: number; column: number; bound: number } | undefined;
  for (let j: number = 0; j < last; ++j) {
    for (let i: number = 0; i < rows.length; ++i) {
      const net: AutoMovieVector3Tuple[] = patch(i, j);
      // One orientation for the complete periodic band. The positive
      // Jacobian of a single cell alone cannot exclude an adjacent
      // patch returning along its shared edge.
      let facing: boolean = true;
      for (let end: number = 0; end <= (j + 1 === last ? 1 : 0); ++end) {
        const normal: AutoMovieVector3Tuple | undefined = normals?.[i]?.[j + end];
        if (!normal) continue;
        const offset: number = 12 * end;
        const u: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(net[offset + 1]!, net[offset]!);
        const v: AutoMovieVector3Tuple = end ? AutoMovieGeometrySolidVector.sub(net[12]!, net[8]!) : AutoMovieGeometrySolidVector.sub(net[4]!, net[0]!);
        const sign: number = Math.sign(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(u, v), normal));
        if (orientation === 0) orientation = sign;
        if (sign === 0 || orientation !== sign) facing = false;
      }
      // Subdivision may certify orientation, but cannot reduce the
      // chord error of a cell that has already reached output density.
      const bound: number = boundHumanPatchDeviation(net, 0);
      if (facing && bound <= toleranceMm && orientedPatch(net)) continue;
      failure ??= { count: 0, row: j, column: i, bound };
      ++failure.count;
    }
  }
  return failure;
}
