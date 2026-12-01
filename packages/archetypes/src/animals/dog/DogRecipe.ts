import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeDog } from "../AutoMovieArchetypeDog";
import type { AutoMovieArchetypeQuadrupedBody } from "../AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedLead } from "../AutoMovieArchetypeQuadrupedLead";
import { dogModelDimensions } from "./dogModelDimensions";
import type { DogCohort } from "./typings/DogCohort";

export namespace DogRecipe {
  export const MODELS: Readonly<
    Record<
      DogCohort,
      Readonly<
        Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
      >
    >
  > = {
    pet: dogModelDimensions("pet"),
    show: dogModelDimensions("show"),
    sled: dogModelDimensions("sled"),
  };

  export function positive(
    axis: string,
    value: number,
    unit: string,
    maximum?: number,
  ): void {
    if (value <= 0 || (maximum !== undefined && value > maximum))
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: "dog",
        axis,
        value,
        feasible: { kind: "range", minimum: 0, maximum: maximum ?? null, unit },
        reason: `${axis} must be positive${maximum === undefined ? "" : ` and fit within ${maximum} ${unit}`}`,
        fix: `supply a ${axis} in the stated range${axis === "collar.width" ? ", or name a cohort with a longer neck" : ""}`,
      });
  }

  export function collar(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeDog.Affordance,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >,
    rig: AutoMovieArchetypeQuadrupedBody.IRig,
    tack: AutoMovieArchetypeDog.ICollar,
  ): void {
    AutoMovieArchetypeQuadrupedLead.lay(builder, rig, "lead", tack, "dog");
  }
}
