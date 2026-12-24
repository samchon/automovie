import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { touching } from "../contact-surfaces/touching";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { ESCALATOR_BANDS } from "./ESCALATOR_BANDS";
import { ESCALATOR_PITCH } from "./ESCALATOR_PITCH";

/** One moving step and its synchronous handrail grips. */
export function treadEscalatorArchetype(
  params: AutoMovieArchetypeEscalator.ITread,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeEscalator.TreadAffordance,
  AutoMovieArchetypeEscalator.TreadDimension
> {
  const { width, mass, handrail, railOffset, railDiameter, plate } = params;
  const offset = width / 2 + railOffset;
  return {
    type: "model",
    id: params.id ?? "escalatorTread",
    location: params.location,
    name: "escalator tread",
    draw: takeStatedSizes<AutoMovieArchetypeEscalator.TreadDimension>({
      family: "escalatorTread",
      units: { width: "m", depth: "m", mass: "kg", handrail: "m" },
      fixed: { width, mass, handrail },
      bands: {
        width: ESCALATOR_BANDS.width,
        handrail: ESCALATOR_BANDS.handrail,
        depth: { minimum: ESCALATOR_PITCH, maximum: ESCALATOR_PITCH, unit: "m", source: "KONE 5.7 step pitch" },
      },
      limits: { mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Individual tread mass" } },
    }),
    ...declareBoxes([
      {
        id: "tread",
        size: [width, plate, ESCALATOR_PITCH],
        on: { part: null },
        by: { y: "max" },
        color: "#3a3f46",
      },
    ]),
    sites: touching([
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
          ["leftRail", offset],
          ["rightRail", -offset],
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
            aperture: railDiameter,
          }) as const,
      ),
    ]),
    physics: { mass, material: "aluminium" },
  };
}
