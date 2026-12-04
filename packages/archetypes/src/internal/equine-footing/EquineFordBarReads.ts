import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { QuadrupedBarrel } from "../quadruped-anatomy/QuadrupedBarrel";
import { EquineFordConstants } from "./EquineFordConstants";

/*
 * Read the articulated bar a ford clearance calculation uses.
 */
export namespace EquineFordBarReads {
  /*
   * A part of a model.
   */
  export function part(
    model: Pick<AutoMovieArchetype, "parts">,
    id: string,
  ): IAutoMovieModelPart {
    const found: IAutoMovieModelPart | undefined = model.parts.find(
      (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
    );
    if (found?.transform === undefined || found.transform === null)
      throw new RangeError(`The crossing needs the transformed ${id} part`);
    return found;
  }

  /*
   * The highest surface of the trunk's barrel, metres in its model.
   */
  export function top(
    model: Pick<AutoMovieArchetype, "archetype" | "record" | "parts">,
  ): number {
    const barrel: QuadrupedBarrel.IBar = QuadrupedBarrel.posed(model, "trunk");
    // The oval capsule's support upward: the axis's rise and its half-ellipsoid's upward reach.
    const lateral: number = QuadrupedBarrel.lateral(barrel).y;
    return (
      Math.max(barrel.from.y, barrel.to.y) +
      Math.sqrt(
        barrel.section.halfWidth ** 2 * lateral * lateral +
          barrel.section.halfDepth ** 2 * (1 - lateral * lateral),
      )
    );
  }

  /*
   * A bar's cylinder or capsule.
   */
  export function shape(bar: IAutoMovieModelPart): EquineFordConstants.IBar {
    const geometry: IAutoMovieModelPart["geometry"] = bar.geometry;
    if (
      geometry.type !== "primitive" ||
      (geometry.shape.type !== "capsule" && geometry.shape.type !== "cylinder")
    )
      throw new RangeError(`The crossing needs the actual ${bar.id} bar`);
    return {
      capsule: geometry.shape.type === "capsule",
      radius: geometry.shape.radius,
      height: geometry.shape.height,
    };
  }
}
