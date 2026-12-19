import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { ESCALATOR_PITCH } from "./ESCALATOR_PITCH";
import { ESCALATOR_PLATE } from "./ESCALATOR_PLATE";
import { ESCALATOR_RAIL_OFFSET } from "./ESCALATOR_RAIL_OFFSET";

/**
 * One moving step as its own rigid model, its top at the origin, with the
 * stretch of handrail beside it on each side.
 */
export function treadEscalatorArchetype(
  escalator: Pick<
    AutoMovieArchetype<
      AutoMovieArchetypeEscalator.Affordance,
      AutoMovieArchetypeEscalator.Dimension
    >,
    "dimensions"
  >,
): AutoMovieArchetype<
  AutoMovieArchetypeEscalator.TreadAffordance,
  AutoMovieArchetypeEscalator.TreadDimension
> {
  const { width, handrail } = escalator.dimensions as Readonly<
    Record<AutoMovieArchetypeEscalator.Dimension, number>
  >;
  const mass: number = 15;
  // Each handrail's centre beyond the step's side, `sign` toward `+X` or `-X`.
  const beside = (sign: 1 | -1): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: sign * 0.5, powers: { width: 1 } },
          { factor: sign * ESCALATOR_RAIL_OFFSET },
        ],
      },
      { width },
    );
  return readArchetypeOperation(
    AutoMovieArchetype.compile<
      AutoMovieArchetypeEscalator.TreadAffordance,
      AutoMovieArchetypeEscalator.TreadDimension
    >({
      name: "escalator tread",
      dimensions: readArchetypeOperation(
        AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeEscalator.TreadDimension>(
          {
            family: "escalatorTread",
            units: { width: "m", depth: "m", mass: "kg" },
          },
        ),
      ),
      derived: { width, depth: ESCALATOR_PITCH, mass },
      ...declareBoxes([
        {
          id: "tread",
          size: [width, ESCALATOR_PLATE, ESCALATOR_PITCH],
          on: { part: null },
          by: { y: "max" },
          color: "#3a3f46",
        },
      ]),
      sites: [
        {
          id: "tread",
          kind: "surface",
          at: { part: "tread", align: { y: "max" } },
          width,
          depth: ESCALATOR_PITCH,
        },
        // The handrails run at the step band's speed (EN 115-1), so the grip
        // above a step keeps its place beside it.
        ...(
          [
            ["leftRail", beside(1)],
            ["rightRail", beside(-1)],
          ] as const
        ).map(
          ([id, x]) =>
            ({
              id,
              kind: "handle",
              symmetry: "round",
              grip: "power",
              at: {
                part: null,
                offset: { x, y: handrail },
                facing: {
                  out: { x: 0, y: 1, z: 0 },
                  along: { x: 0, y: 0, z: 1 },
                },
              },
              length: ESCALATOR_PITCH,
              aperture: 0.08,
            }) as const,
        ),
      ],
      physics: { mass, material: "aluminium" },
    }),
  );
}
