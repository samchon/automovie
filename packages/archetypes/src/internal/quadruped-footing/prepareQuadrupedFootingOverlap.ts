import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { QUADRUPED_FOOTING_SIDES } from "./QUADRUPED_FOOTING_SIDES";

/**
 * Read a placed solid's horizontal extent once, from its lowest surface turned
 * to each world side, and prepare whether it overlaps a footing patch.
 * Parameter lowest: The solid's lowest surface height under a world transform.
 * Parameter world: The solid's world transform.
 * Returns: Whether the solid's extent meets a patch's open X and Z intervals.
 */
export function prepareQuadrupedFootingOverlap(
  lowest: (transform: IAutoMovieTransform) => number,
  world: IAutoMovieTransform,
): (patch: Pick<AutoMovieArchetypeQuadrupedFooting.IPlane, "x" | "z">) => boolean {
  const [minX, maxX, minZ, maxZ]: number[] = QUADRUPED_FOOTING_SIDES.map(
    (side: IAutoMovieTransform, index: number): number =>
      (index % 2 === 0 ? 1 : -1) * lowest(AutoMovieArchetypeFrame.compose(side, world)),
  );
  return (patch: Pick<AutoMovieArchetypeQuadrupedFooting.IPlane, "x" | "z">): boolean =>
    minX! < patch.x[1] && maxX! > patch.x[0] && minZ! < patch.z[1] && maxZ! > patch.z[0];
}
