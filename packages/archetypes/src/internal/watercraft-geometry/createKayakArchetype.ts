import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { KAYAK_BANDS } from "./KAYAK_BANDS";
import { KAYAK_FLOOR } from "./KAYAK_FLOOR";
import { KAYAK_PAINT } from "./KAYAK_PAINT";
import { KAYAK_POLYMER } from "./KAYAK_POLYMER";
import { KAYAK_UNITS } from "./KAYAK_UNITS";
import { KAYAK_WALL } from "./KAYAK_WALL";
import { declareHullWall } from "./declareHullWall";

/** A sit-inside kayak with an open cockpit and fixed footbraces. */
export function createKayakArchetype(
  params: AutoMovieArchetypeKayak.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeKayak.Affordance,
  AutoMovieArchetypeKayak.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "kayak",
    units: KAYAK_UNITS,
    seed,
    fixed: params,
    bands: KAYAK_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareKayak(dimensions.value, params.id));
}

function declareKayak(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeKayak.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKayak.Affordance,
  AutoMovieArchetypeKayak.Dimension
> {
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeKayak.Dimension, number>
  >;
  const end: number = 0.5 * d.length;
  const middle: number = 0.5 * d.cockpitLength;
  const rim: number = (KAYAK_FLOOR + d.depth);
  const opening: number = 0.5 * d.cockpitWidth;
  const back: number = -end;
  const tail: number = -middle;
  const aftMiddle: number = -0.78 * middle;
  const foreMiddle: number = 0.78 * middle;
  const widest: number = 0.5 * d.beam;
  // Station, half-width, keel and the cockpit's half-width there.
  const stations: readonly (readonly [number, number, number, number])[] = [
    [back, 0.008, (rim - 0.06), 0],
    [-0.7 * end, 0.31 * d.beam, KAYAK_FLOOR * 0.68, 0],
    [tail, 0.46 * d.beam, KAYAK_FLOOR, 0],
    [aftMiddle, widest, KAYAK_FLOOR, opening],
    [foreMiddle, widest, KAYAK_FLOOR, opening],
    [middle, 0.44 * d.beam, KAYAK_FLOOR, 0],
    [0.7 * end, 0.26 * d.beam, KAYAK_FLOOR * 0.59, 0],
    [end, 0.008, (rim - 0.05), 0],
  ];
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  const seat = { width: 0.39, depth: 0.32, top: KAYAK_FLOOR + 0.094, z: -0.29 };
  const boxes = declareBoxes([
    {
      id: "seat-pan",
      size: [seat.width, 0.058, seat.depth],
      on: { part: null, offset: { y: seat.top, z: seat.z } },
      by: { y: "max" },
      color: KAYAK_POLYMER,
    },
    {
      id: "seat-back",
      size: [seat.width * 0.84, 0.17, 0.064],
      on: {
        part: "seat-pan",
        align: { y: "max" },
        offset: { y: 0.062, z: -seat.depth * 0.48 },
        turn: { x: -9 },
      },
      color: KAYAK_POLYMER,
    },
    ...sides.map(
      ([side, sign]): IBoxRow => ({
        id: `${side}Foot-plate`,
        size: [0.105, 0.024, 0.21],
        on: {
          part: null,
          offset: { x: sign * 0.16, y: KAYAK_FLOOR + 0.125, z: 0.53 },
          turn: { x: -70 },
        },
        color: KAYAK_POLYMER,
      }),
    ),
  ]);
  return {
    id,
    name: "sit-inside kayak",
    dimensions,
    parts: [
      declareHullWall(
        "side",
        KAYAK_PAINT,
        stations.map(([z, half, keel]) => {
          const inside: number = 0.93 * half;
          const chine: number = (0.46 * keel + 0.46 * rim);
          return {
            z,
            outer: [
              [0.94 * half, rim],
              [half, chine],
              [0.56 * half, keel],
            ],
            inner: [
              [0.94 * inside, rim],
              [inside, (chine + KAYAK_WALL)],
              [0.56 * inside, (keel + KAYAK_WALL)],
            ],
          };
        }),
      ),
      ...sides.map(
        ([side, sign]): IAutoMovieModelElement => ({
          id: `deck-${side}`,
          shape: {
            type: "loft",
            outer: stations.map(([z, half, , open]) => {
              const chined: number = sign * 0.94 * half;
              const edge: number = sign * open;
              const under: number = (rim - KAYAK_WALL);
              return [
                { x: chined, y: rim, z },
                { x: edge, y: rim, z },
                { x: edge, y: under, z },
                { x: chined, y: under, z },
              ];
            }),
          },
          color: KAYAK_PAINT,
        }),
      ),
      {
        id: "coaming",
        shape: {
          type: "path",
          radius: 0.012,
          closed: true,
          points: [
            { x: 0, y: rim, z: tail },
            { x: opening, y: rim, z: aftMiddle },
            { x: opening, y: rim, z: foreMiddle },
            { x: 0, y: rim, z: middle },
            { x: -opening, y: rim, z: foreMiddle },
            { x: -opening, y: rim, z: aftMiddle },
          ],
        },
        color: KAYAK_POLYMER,
      },
      ...boxes.parts,
    ],
    connections: boxes.connections,
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: "seat-pan", align: { y: "max", z: "max" } },
        width: seat.width,
        depth: seat.depth,
      },
      ...sides.map(
        ([side]): IAutoMovieModelSite<AutoMovieArchetypeKayak.Affordance> => ({
          id: `${side}Foot`,
          kind: "surface",
          at: {
            part: `${side}Foot-plate`,
            align: { y: "max" },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          width: 0.21,
          depth: 0.105,
        }),
      ),
    ],
    physics: { mass: d.mass, material: "composite", acoustic: "plastic" },
  };
}
