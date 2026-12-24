import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import { AutoMovieArchetypeDensity } from "../../models/core/AutoMovieArchetypeDensity";
import type { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";
import { touching } from "../contact-surfaces/touching";
import { DECK_BANDS } from "./DECK_BANDS";
import { DECK_PAINT } from "./DECK_PAINT";
import { DECK_RAIL_PAINT } from "./DECK_RAIL_PAINT";
import { DECK_UNITS } from "./DECK_UNITS";
import type { IBoxRow } from "./IBoxRow";
import { declareBoxes } from "./declareBoxes";

type Dim = AutoMovieArchetypeDeck.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dim>;

/** A stretch of weather deck with a guardrail along each side. */
export function createDeckArchetype(
  params: AutoMovieArchetypeDeck.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDeck.Affordance, Dim> {
  const { location, id, ...fixed } = params;
  const length = { dimension: "length" } as const;
  const beam = { dimension: "beam" } as const;
  const plate = { dimension: "plate" } as const;
  const height = { dimension: "height" } as const;
  const toprail = { dimension: "toprail" } as const;
  const wall = { dimension: "wall" } as const;
  const rail = { dimension: "rail" } as const;
  const lowest = { dimension: "lowest" } as const;
  const opening = { dimension: "opening" } as const;
  const spacing = { dimension: "spacing" } as const;
  const breadth = { dimension: "breadth" } as const;
  const thickness = { dimension: "thickness" } as const;

  const rise: Bind<number> = {
    operator: "-",
    left: { operator: "-", left: height, right: toprail },
    right: lowest,
  };
  const toprailRadius: Bind<number> = { operator: "*", left: 0.5, right: toprail };
  const post: Bind<number> = { operator: "-", left: height, right: toprailRadius };
  const railRadius: Bind<number> = { operator: "*", left: 0.5, right: rail };
  const lowestAxis: Bind<number> = { operator: "+", left: lowest, right: railRadius };
  const step: Bind<number> = { operator: "+", left: rail, right: opening };
  const clear: Bind<number> = {
    operator: "-",
    left: beam,
    right: { operator: "*", left: 2, right: breadth },
  };
  const bore: Bind<number> = { operator: "-", left: toprailRadius, right: wall };
  const sides = [
    { side: "left", edge: "max", sign: 1 },
    { side: "right", edge: "min", sign: -1 },
  ] as const;

  const boxes: Bind<IBoxRow>[] = [
    {
      id: "plate",
      size: [beam, plate, length],
      on: { part: null },
      by: { y: "max" },
      color: DECK_PAINT,
      surface: "steel",
    },
    ...sides.map(
      ({ side, edge }): Bind<IBoxRow> => ({
        id: `stanchion-${side}`,
        size: [breadth, post, thickness],
        on: { part: null },
        by: { x: edge, y: "min" },
        color: DECK_RAIL_PAINT,
        surface: "steel",
      }),
    ),
  ];
  const placed = declareBoxes<Dim>(boxes);
  return {
    type: "model",
    location,
    id: id ?? "deck",
    name: "deck",
    draw: {
      family: "deck",
      units: DECK_UNITS,
      seed,
      fixed,
      bands: DECK_BANDS,
      laws: {
        minBeam: { operator: "*", left: 2, right: breadth },
      },
      limits: {
        length: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Authored deck stretch length in metres.",
        },
        beam: {
          required: true,
          minimum: "minBeam",
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Authored ship beam wider than its two stanchions.",
        },
        plate: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Authored deck plate thickness in metres.",
        },
      },
    },
    parts: [
      ...placed.parts,
      ...sides.map(
        ({ side }): Bind<IAutoMovieModelElement> => ({
          id: `toprail-${side}`,
          shape: {
            type: "tube",
            segments: 16,
            stations: [
              { y: 0, outer: toprailRadius, inner: bore },
              { y: length, outer: toprailRadius, inner: bore },
            ],
          },
          color: DECK_RAIL_PAINT,
          surface: "steel",
        }),
      ),
      ...sides.map(
        ({ side }): Bind<IAutoMovieModelElement> => ({
          id: `rail-${side}`,
          shape: {
            type: "strut",
            radius: railRadius,
            from: { part: null },
            to: { part: null, offset: { z: length } },
          },
          color: DECK_RAIL_PAINT,
          surface: "steel",
        }),
      ),
    ],
    connections: [
      ...placed.connections,
      ...sides.map(
        ({ side, edge, sign }): Bind<IAutoMovieModelConnection> => ({
          parent: {
            part: "plate",
            align: { x: edge, y: "max", z: "min" },
            offset: {
              x: { operator: "*", left: -0.5 * sign, right: breadth },
              y: post,
            },
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
          child: { part: `toprail-${side}`, align: { y: "min" } },
        }),
      ),
    ],
    repeats: [
      ...sides.map(
        ({ side, edge }): Bind<IAutoMovieModelRepeat> => ({
          parts: [`stanchion-${side}`],
          at: { part: "plate", align: { x: edge, y: "max", z: "min" } },
          course: {
            type: "line",
            along: "z",
            align: "min",
            length,
            space: "between",
          },
          spacing: { most: spacing },
        }),
      ),
      ...sides.map(
        ({ side, edge, sign }): Bind<IAutoMovieModelRepeat> => ({
          parts: [`rail-${side}`],
          at: {
            part: "plate",
            align: { x: edge, y: "max", z: "min" },
            offset: {
              x: { operator: "*", left: -0.5 * sign, right: breadth },
              y: lowestAxis,
            },
          },
          course: {
            type: "line",
            along: "y",
            align: "min",
            length: rise,
            space: "start",
          },
          spacing: { most: step },
          first: 1,
        }),
      ),
    ],
    sites: touching([
      ...sides.map(({ side }) => ({
        id: `${side}Rail` as const,
        kind: "bar" as const,
        symmetry: "round" as const,
        at: {
          part: `toprail-${side}`,
          align: { y: "center" as const },
          axes: "model" as const,
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
        grip: "power" as const,
        aperture: toprail,
        length,
      })),
      {
        id: "deck",
        kind: "surface",
        at: { part: "plate", align: { y: "max" } },
        width: clear,
        depth: length,
      },
    ]),
    physics: { density: AutoMovieArchetypeDensity.STEEL, material: "steel" },
  };
}
