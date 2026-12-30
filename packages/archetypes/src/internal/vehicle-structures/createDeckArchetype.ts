import { scaled } from "../authored-measures/scaled";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import { AutoMovieArchetypeDensity } from "../../models/core/AutoMovieArchetypeDensity";
import type { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { DECK_COLORS } from "./DECK_COLORS";
import { DECK_GUARD } from "./DECK_GUARD";
import { DECK_RULES } from "./DECK_RULES";
import { DECK_UNITS } from "./DECK_UNITS";
import type { IBoxRow } from "./IBoxRow";
import { declareBoxes } from "./declareBoxes";

/** A stretch of weather deck with a guardrail along each side. */
export function createDeckArchetype(
  params: AutoMovieArchetypeDeck.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDeck.Affordance, Dim> {
  const { location, id, guard = "iso5480", colors, ...fixed } = params;
  const paint = { ...DECK_COLORS, ...colors };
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
  const toprailRadius: Bind<number> = {
    operator: "*",
    left: 0.5,
    right: toprail,
  };
  const post: Bind<number> = {
    operator: "-",
    left: height,
    right: toprailRadius,
  };
  const railRadius: Bind<number> = { operator: "*", left: 0.5, right: rail };
  const lowestAxis: Bind<number> = {
    operator: "+",
    left: lowest,
    right: railRadius,
  };
  const step: Bind<number> = { operator: "+", left: rail, right: opening };
  const clear: Bind<number> = {
    operator: "-",
    left: beam,
    right: { operator: "*", left: 2, right: breadth },
  };
  const bore: Bind<number> = {
    operator: "-",
    left: toprailRadius,
    right: wall,
  };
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
      color: paint.plate,
      surface: "steel",
    },
    ...sides.map(
      ({ side, edge }): Bind<IBoxRow> => ({
        id: `stanchion-${side}`,
        size: [breadth, post, thickness],
        on: { part: null },
        by: { x: edge, y: "min" },
        color: paint.guard,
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
    draw: withReference<Dim>({
      family: "deck",
      units: DECK_UNITS,
      seed,
      fixed,
      choices: {
        guard: {
          value: guard,
          options: {
            iso5480: { limits: DECK_RULES },
            specimen: {
              limits: authoredLimits<Dim>(DECK_UNITS, Object.fromEntries(
                  Object.keys(DECK_GUARD).map((key) => [
                    key,
                    `The guardrail has a ${key}.`,
                  ]),
                )),
            },
          },
        },
      },
      constraints: [
        {
          terms: { height: 1, toprail: -1, lowest: -1, rail: -1 },
          minimum: 0,
          reason: "The lowest rail runs below the toprail.",
        },
        {
          terms: { toprail: 0.5, wall: -1 },
          minimum: 0,
          reason: "The toprail's wall lies within its tube.",
        },
      ],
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
          source: "Deck stretch length in metres.",
        },
        beam: {
          required: true,
          minimum: "minBeam",
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Ship beam wider than its two stanchions.",
        },
        plate: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Deck plate thickness in metres.",
        },
      },
    }, DECK_GUARD),
    parts: [
      ...placed.parts,
      ...sides.map(
        ({ side }): Bind<IAutoMovieModelElement> => ({
          id: `toprail-${side}`,
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: toprailRadius, inner: bore },
              { y: length, outer: toprailRadius, inner: bore },
            ],
          },
          color: paint.guard,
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
          color: paint.guard,
          surface: "steel",
        }),
      ),
    ],
    // The stanchions reach the top rail's axis, and the lower rails run through them.
    fits: sides.map(({ side }) => ({
      parts: [`stanchion-${side}`, `toprail-${side}`, `rail-${side}`],
      depth: { operator: "max" as const, left: toprailRadius, right: railRadius },
    })),
    connections: [
      ...placed.connections,
      ...sides.map(
        ({ side, edge, sign }): Bind<IAutoMovieModelConnection> => ({
          parent: {
            part: "plate",
            align: { x: edge, y: "max", z: "min" },
            offset: {
              x: { operator: "*", left: scaled<never>(-0.5, sign), right: breadth },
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
              x: { operator: "*", left: scaled<never>(-0.5, sign), right: breadth },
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
    rig: { symmetries: sidesAlike([["leftRail", "rightRail"]]) },
    sites: touching([
      ...sides.map(({ side }) => ({
        id: `${side}Rail` as const,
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
        aperture: toprail,
        length,
      })),
      {
        id: "top",
        at: { part: "plate", align: { y: "max" } },
        width: clear,
        depth: length,
      },
    ]),
    physics: { density: AutoMovieArchetypeDensity.STEEL, material: "steel" },
  };
}
type Dim = AutoMovieArchetypeDeck.Dimension;

type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dim>;
