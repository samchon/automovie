import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { touching } from "../contact-surfaces/touching";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { MOVING_WALKWAY_BANDS } from "./MOVING_WALKWAY_BANDS";

/** The moving pallet assembly has its own mass and shares the fixed band's footprint. */
export function beltMovingWalkwayArchetype(
  params: AutoMovieArchetypeMovingWalkway.IBelt,
): IAutoMovieModelDeclaration<"band", AutoMovieArchetypeMovingWalkway.BeltDimension> {
  const { width, length, mass, plate } = params;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "walkwayBelt",
    name: "walkway belt",
    draw: takeStatedSizes<AutoMovieArchetypeMovingWalkway.BeltDimension>({
      family: "walkwayBelt",
      units: { width: "m", length: "m", mass: "kg" },
      fixed: { width, length, mass },
      bands: { width: MOVING_WALKWAY_BANDS.width, length: MOVING_WALKWAY_BANDS.length },
      limits: { mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Moving pallet assembly mass" } },
    }),
    ...declareBoxes([{
      id: "band",
      size: [width, plate, length],
      on: { part: null },
      by: { y: "max", z: "min" },
      color: "#3a3f46",
    }]),
    sites: touching([{
      id: "band",
      kind: "surface",
      at: { part: "band", align: { y: "max" } },
      width,
      depth: length,
    }]),
    physics: { mass, material: "aluminium" },
  };
}
