import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { MOVING_WALKWAY_BANDS } from "./MOVING_WALKWAY_BANDS";
import { MOVING_WALKWAY_BUILD } from "./MOVING_WALKWAY_BUILD";
import { MOVING_WALKWAY_COLORS } from "./MOVING_WALKWAY_COLORS";
import { MOVING_WALKWAY_SIDES } from "./MOVING_WALKWAY_SIDES";
import { MOVING_WALKWAY_UNITS } from "./MOVING_WALKWAY_UNITS";
import { declareBalustrades } from "./declareBalustrades";

/**
 * A band of pallets that runs level between two landings and back below, with a
 * handrail on a balustrade and a skirt on each side.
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
  const { skirt, balustrade } = { ...MOVING_WALKWAY_SIDES, ...params.sides };
  const colors = { ...MOVING_WALKWAY_COLORS, ...params.colors };
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const handrail = { dimension: "handrail" } as const;
  const mass = { dimension: "mass" } as const;
  const across: Value = { operator: "+", left: width, right: scaled<Dimension>(2, railOffset) };
  const rail: Value = { operator: "*", left: 0.5, right: across };
  const opposite: Value = { operator: "*", left: -0.5, right: across };
  const side: Value = { operator: "*", left: 0.5, right: width };
  // The pallets hang from the course that comes back this far below.
  const drop = scaled<Dimension>(2, turn);
  const balustrades = declareBalustrades<Dimension>({
    line: [
      { y: 0, z: 0 },
      { y: 0, z: length },
    ],
    side,
    rail: railOffset,
    railDiameter,
    handrail,
    skirt,
    balustrade,
    drop,
    landing,
    colors,
    beside: (name) => ({ rails: [`${name}Rail`], skirts: [`${name}Skirt`] }),
  });
  // Beside the pallets from comb to comb, and under each landing beside those that turn.
  const skirts = declareBoxes<Dimension>(
    ([["left", 1, "min"], ["right", -1, "max"]] as const).flatMap((
      [name, sign, inner],
    ) =>
      (
        [
          ["Skirt", 0, "min", length, skirt.above],
          ["EntryPit", 0, "max", landing, scaled<Dimension>(-1, plate)],
          ["ExitPit", length, "min", landing, scaled<Dimension>(-1, plate)],
        ] as const
      ).map(([id, z, by, depth, top]) => ({
        id: `${name}${id}`,
        size: [skirt.thickness, sum<Dimension>(drop, top), depth] as const,
        on: { part: null, offset: { x: scaled<Dimension>(sign, sum<Dimension>(side, skirt.gap)), y: top, z } },
        by: { x: inner, y: "max", z: by } as const,
        color: colors.skirts,
      })),
    ),
  );
  const plates = declareBoxes<Dimension>([
    {
      id: "entryLanding",
      size: [across, plate, landing],
      on: { part: null },
      by: { y: "max", z: "max" },
      color: colors.landings,
    },
    {
      id: "exitLanding",
      size: [across, plate, landing],
      on: { part: null, offset: { z: length } },
      by: { y: "max", z: "min" },
      color: colors.landings,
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
    draw: {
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
        {
          terms: { handrail: 1 },
          minimum: skirt.above,
          open: "minimum",
          reason: "The handrail runs above the deck beside the pallets.",
        },
      ],
    },
    parts: [
      ...plates.parts,
      ...skirts.parts,
      ...balustrades.parts,
      {
        id: "pallet",
        color: colors.pallets,
        // In the frame of its place on the band, whose +Y lies along the model's +X
        // and whose +X looks into the band.
        shape: { type: "box", width: plate, height: width, depth: pitch },
      },
      ...declareBars<Dimension>(
        sides.map(([side, x]) => ({
          id: `${side}Rail`,
          radius: scaled<Dimension>(0.5, railDiameter),
          // Along the pallet band, from its entry end to its exit end.
          from: { part: null, offset: { x, y: handrail } },
          to: { part: null, offset: { x, y: handrail, z: length } },
          color: colors.rails,
        })),
      ),
    ],
    // The pallets turn down through the edges of the landing plates, as cleats through a comb,
    // and their undersides close up where the band bends.
    fits: [
      ...balustrades.fits,
      { parts: ["entryLanding", "exitLanding", "pallet"], depth: scaled<Dimension>(0.5, plate) },
    ],
    connections: [
      ...plates.connections,
      ...skirts.connections,
      ...balustrades.connections,
      { parent: { part: null }, child: { part: "pallet", align: { x: "min" } } },
    ],
    repeats: [
      {
        parts: ["pallet"],
        at: {
          part: null,
          offset: { y: scaled<Dimension>(-1, turn), z: scaled(0.5, length) },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        // Both ends of a pallet lie on the course, which turns down at each comb.
        course: {
          type: "oval",
          radius: turn,
          lap: sum(scaled(2, length), scaled<Dimension>(2, scaled<Dimension>(Math.PI, turn))),
          link: pitch,
        },
        // Equal steps over the whole way round, by a hair closer than their pitch.
        spacing: { most: pitch },
        travels: { id: "band", by: { of: "run" }, step: "distance" },
        sites: touching([
          {
            id: "pallet",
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
            at: { part: id, align: { y: "max" } },
            width,
            depth: landing,
          }) as const,
      ),
      {
        id: "band",
        at: { part: null, offset: { z: scaled(0.5, length) } },
        width,
        depth: length,
      },
      ...sides.map(
        ([side]) =>
          ({
            id: `${side}Handrail`,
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
