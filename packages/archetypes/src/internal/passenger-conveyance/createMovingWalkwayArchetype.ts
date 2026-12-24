import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { MOVING_WALKWAY_BANDS } from "./MOVING_WALKWAY_BANDS";
import { MOVING_WALKWAY_BUILD } from "./MOVING_WALKWAY_BUILD";
import { MOVING_WALKWAY_UNITS } from "./MOVING_WALKWAY_UNITS";

/**
 * A band of pallets that runs level between two landings and back below, with a
 * handrail on each side.
 */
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
  const { pitch, turn } = { ...MOVING_WALKWAY_BUILD, ...params.pallets };
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const handrail = { dimension: "handrail" } as const;
  const mass = { dimension: "mass" } as const;
  const across: Value = { operator: "+", left: width, right: 2 * railOffset };
  const rail: Value = { operator: "*", left: 0.5, right: across };
  const opposite: Value = { operator: "*", left: -0.5, right: across };
  const plates = declareBoxes<Dimension>([
    {
      id: "entryLanding",
      size: [across, plate, landing],
      on: { part: null },
      by: { y: "max", z: "max" },
      color: "#8a8f96",
    },
    {
      id: "exitLanding",
      size: [across, plate, landing],
      on: { part: null, offset: { z: length } },
      by: { y: "max", z: "min" },
      color: "#8a8f96",
    },
  ]);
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
      fixed: { length: params.length, width: params.width, handrail: params.handrail, mass: params.mass },
      bands: MOVING_WALKWAY_BANDS,
      limits: { mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Installed mass" } },
      constraints: [
        {
          terms: { length: 1 },
          minimum: pitch,
          reason: "A pallet lies level between the two combs.",
        },
      ],
    }),
    parts: [
      ...plates.parts,
      {
        id: "pallet",
        color: "#3a3f46",
        // In the frame of its place on the band, whose +Y lies along the model's +X
        // and whose +X looks into the band.
        shape: { type: "box", width: plate, height: width, depth: pitch },
      },
      ...declareBars<Dimension>(
        sides.map(([side, x]) => ({
          id: `${side}Rail`,
          radius: railDiameter / 2,
          // Along the pallet band, from its entry end to its exit end.
          from: { part: null, offset: { x, y: handrail } },
          to: { part: null, offset: { x, y: handrail, z: length } },
          color: "#111111",
        })),
      ),
    ],
    connections: [
      ...plates.connections,
      { parent: { part: null }, child: { part: "pallet", align: { x: "min" } } },
    ],
    repeats: [
      {
        parts: ["pallet"],
        at: {
          part: null,
          offset: { y: -turn, z: scaled(0.5, length) },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        // Both ends of a pallet lie on the course, which turns down at each comb.
        course: {
          type: "oval",
          radius: turn,
          lap: sum(scaled(2, length), 2 * Math.PI * turn),
          link: pitch,
        },
        // Equal steps over the whole way round, by a hair closer than their pitch.
        spacing: { most: pitch },
        travels: { id: "band", by: { of: "run" }, step: pitch },
        sites: touching([
          {
            id: "pallet",
            kind: "surface",
            at: {
              part: null,
              facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
            },
            width,
            depth: pitch,
          },
          // The handrails run at the band's speed (EN 115-1), so the grip above a
          // pallet keeps its place beside it.
          ...(
            [
              ["leftGrip", rail],
              ["rightGrip", opposite],
            ] as const
          ).map(
            ([id, y]) =>
              ({
                id,
                kind: "handle",
                symmetry: "round",
                grip: "power",
                at: {
                  part: null,
                  offset: { x: scaled(-1, handrail), y },
                  facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
                },
                length: pitch,
                aperture: railDiameter,
              }) as const,
          ),
        ]),
      },
    ],
    sites: touching([
      ...(["entryLanding", "exitLanding"] as const).map(
        (id) =>
          ({
            id,
            kind: "surface",
            at: { part: id, align: { y: "max" } },
            width,
            depth: landing,
          }) as const,
      ),
      {
        id: "band",
        kind: "surface",
        at: { part: null, offset: { z: scaled(0.5, length) } },
        width,
        depth: length,
      },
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
    rig: { channels: [{ id: "run", unit: "m", range: null, rest: 0 }] },
    physics: { mass, material: "steel" },
  };
}
