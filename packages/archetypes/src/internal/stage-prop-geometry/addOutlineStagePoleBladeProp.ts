import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeStageWeaponProp } from "../../props/AutoMovieArchetypeStageWeaponProp";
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
  for (let index: number = 1; index < sections.length; index++) {
    const points: IAutoMovieVector3[] = [];
    for (const [y, left, right] of [sections[index - 1]!, sections[index]!])
      for (const x of [left, right])
        for (const z of [-halfThickness, halfThickness])
          points.push(AutoMovieEngineVector3.create(x * height, y * height, z));
    builder.convex(`${id}-${index}`, points, undefined, { color: "#968ccc" });
  }
}
