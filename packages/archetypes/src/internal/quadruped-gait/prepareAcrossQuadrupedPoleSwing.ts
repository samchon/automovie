import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";
import type { IQuadrupedPoleSwingCrossing } from "./IQuadrupedPoleSwingCrossing";

/**
 * A point's horizontal distance to a pole's axis and the axis's height at its
 * nearest point.
 */
export function prepareAcrossQuadrupedPoleSwing(
  pole: AutoMovieArchetypeQuadrupedFooting.IPole,
): (at: IAutoMovieVector3) => IQuadrupedPoleSwingCrossing {
  const { x, y, z }: IAutoMovieVector3 = pole.from;
  const dx: number = pole.to.x - pole.from.x;
  const dy: number = pole.to.y - pole.from.y;
  const dz: number = pole.to.z - pole.from.z;
  const length: number = dx * dx + dz * dz;
  return (at: IAutoMovieVector3): IQuadrupedPoleSwingCrossing => {
    const share: number = length > 0
      ? Math.max(0, Math.min(1, ((at.x - x) * dx + (at.z - z) * dz) / length))
      : 0;
    return {
      distance: Math.hypot(at.x - (x + dx * share), at.z - (z + dz * share)),
      height: y + dy * share,
    };
  };
}
