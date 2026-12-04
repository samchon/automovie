import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeDog } from "../../animals/AutoMovieArchetypeDog";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedLead } from "../../animals/AutoMovieArchetypeQuadrupedLead";
import { dogModelDimensions } from "./dogModelDimensions";
import { measureDogNeckLength } from "./measureDogNeckLength";
import type { DogCohort } from "./DogCohort";

export namespace DogRecipe {
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeQuadrupedBody.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    withersHeight: "m",
    girth: "m",
    mass: "kg",
    tempo: "",
  };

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

  export const TEMPO: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.of(
    "",
    -1,
    1,
    "one standard deviation around the pooled Labrador stride time: Light et al. 2010, AJVR 71:997, doi:10.2460/ajvr.71.9.997",
  );

  export const NECK_LENGTHS: Readonly<Record<DogCohort, number>> = {
    pet: measureDogNeckLength("pet", MODELS.pet),
    show: measureDogNeckLength("show", MODELS.show),
    sled: measureDogNeckLength("sled", MODELS.sled),
  };

  export const COLLAR_DIMENSIONS: readonly (keyof AutoMovieArchetypeDog.ICollar)[] =
    ["width", "thickness", "leadLength", "leadRadius"];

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
