import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeStageWeaponProp } from "../../props/equipment/AutoMovieArchetypeStageWeaponProp";
import type { StagePoleBladePropSection } from "./StagePoleBladePropSection";

/**
 * Extrude one small convex cell between each pair of adjacent outline sections.
 */
export function addOutlineStagePoleBladeProp(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeStageWeaponProp.Affordance,
    AutoMovieArchetypeStageWeaponProp.Dimension
  >,
  id: string,
  sections: readonly StagePoleBladePropSection[],
  height: number,
): void {
  const halfThickness: number = 0.012 * height;
  let lower: StagePoleBladePropSection | undefined = undefined;
  let index: number = 0;
  for (const upper of sections) {
    if (lower !== undefined) {
      const points: IAutoMovieVector3[] = [];
      for (const [y, left, right] of [lower, upper])
        for (const x of [left, right])
          for (const z of [-halfThickness, halfThickness])
            points.push(AutoMovieCoreVector3.create(x * height, y * height, z));
      builder.convex(`${id}-${index}`, points, undefined, { color: "#968ccc" });
    }
    lower = upper;
    index++;
  }
}
