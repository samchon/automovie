import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { MOVING_WALKWAY_PLATE } from "./MOVING_WALKWAY_PLATE";

/** A walkway's moving pallet band as its own rigid model. */
export function beltMovingWalkwayArchetype(
  walkway: Pick<
    AutoMovieArchetype<
      AutoMovieArchetypeMovingWalkway.Affordance,
      AutoMovieArchetypeMovingWalkway.Dimension
    >,
    "dimensions"
  >,
): AutoMovieArchetype<"band", AutoMovieArchetypeMovingWalkway.BeltDimension> {
  const { length, width } = walkway.dimensions as Readonly<
    Record<AutoMovieArchetypeMovingWalkway.Dimension, number>
  >;
  return readArchetypeOperation(
    AutoMovieArchetype.compile<
      "band",
      AutoMovieArchetypeMovingWalkway.BeltDimension
    >({
      name: "walkway belt",
      dimensions: readArchetypeOperation(
        AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeMovingWalkway.BeltDimension>(
          {
            family: "walkwayBelt",
            units: { width: "m", length: "m", mass: "kg" },
          },
        ),
      ),
      derived: { width, length },
      ...declareBoxes([
        {
          id: "band",
          size: [width, MOVING_WALKWAY_PLATE, length],
          on: { part: null },
          by: { y: "max", z: "min" },
          color: "#3a3f46",
        },
      ]),
      sites: [
        {
          id: "band",
          kind: "surface",
          at: { part: "band", align: { y: "max" } },
          width,
          depth: length,
        },
      ],
      // 40 kg a metre of band: a provisional construction estimate.
      physics: {
        massPer: { metre: 40, part: "band", along: "z" },
        material: "aluminium",
      },
    }),
  );
}
