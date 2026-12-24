import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { MOVING_WALKWAY_BANDS } from "./MOVING_WALKWAY_BANDS";
import { MOVING_WALKWAY_UNITS } from "./MOVING_WALKWAY_UNITS";

/** A level pallet band between two landings, with a handrail on each side. */
export function createMovingWalkwayArchetype(
  params: AutoMovieArchetypeMovingWalkway.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMovingWalkway.Affordance,
  AutoMovieArchetypeMovingWalkway.Dimension
> {
  type Dimension = AutoMovieArchetypeMovingWalkway.Dimension;
  type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
  const { plate, landing, railOffset, railDiameter } = params;
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const handrail = { dimension: "handrail" } as const;
  const mass = { dimension: "mass" } as const;
  const across: Value = { operator: "+", left: width, right: 2 * railOffset };
  const rail: Value = { operator: "*", left: 0.5, right: across };
  const opposite: Value = { operator: "*", left: -0.5, right: across };
  const top = { part: null };
  // The slab under a band that is a model of its own, by that band's thickness.
  const drop: number = params.moving === true ? plate : 0;
  const plates = declareBoxes<Dimension>([
    {
      id: "entryLanding",
      size: [across, plate, landing],
      on: top,
      by: { y: "max", z: "max" },
      color: "#8a8f96",
    },
    {
      id: "band",
      size: [width, plate, length],
      on: { ...top, offset: { y: -drop } },
      by: { y: "max", z: "min" },
      color: "#4b5058",
    },
    {
      id: "exitLanding",
      size: [across, plate, landing],
      on: { part: "band", align: { y: "max", z: "max" }, offset: { y: drop } },
      by: { y: "max", z: "min" },
      color: "#8a8f96",
    },
  ]);
  const height: Value = { operator: "+", left: handrail, right: drop };
  const sides = [
    ["left", rail],
    ["right", opposite],
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "movingWalkway",
    name: "moving walkway",
    draw: takeStatedSizes<Dimension>({
      family: "movingWalkway",
      units: MOVING_WALKWAY_UNITS,
      seed,
      fixed: params,
      bands: MOVING_WALKWAY_BANDS,
      limits: { mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Installed mass" } },
    }),
    parts: [
      ...plates.parts,
      ...declareBars<Dimension>(
        sides.map(([side, x]) => ({
          id: `${side}Rail`,
          radius: railDiameter / 2,
          // Along the pallet band, from its entry end to its exit end.
          from: {
            part: "band",
            align: { y: "max", z: "min" },
            offset: { x, y: height },
          },
          to: {
            part: "band",
            align: { y: "max", z: "max" },
            offset: { x, y: height },
          },
          color: "#111111",
        })),
      ),
    ],
    connections: plates.connections,
    sites: touching([
      ...(
        [
          ["entryLanding", landing, 0],
          ["exitLanding", landing, 0],
          ["band", length, drop],
        ] as const
      ).map(
        ([plate, depth, over]) =>
          ({
            id: plate,
            kind: "surface",
            at: { part: plate, align: { y: "max" }, offset: { y: over } },
            width,
            depth,
          }) as const,
      ),
      ...sides.map(
        ([side]) =>
          ({
            id: `${side}Handrail`,
            kind: "handle",
            symmetry: "round",
            grip: "power",
            at: {
              part: `${side}Rail`,
              axes: "model",
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            length,
            aperture: railDiameter,
          }) as const,
      ),
    ]),
    physics: { mass, material: "steel" },
  };
}
