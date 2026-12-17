import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeDensity } from "../../core/AutoMovieArchetypeDensity";
import type { AutoMovieArchetypeDeck } from "../../vehicles/water/AutoMovieArchetypeDeck";
import { DECK_BANDS } from "./DECK_BANDS";
import { DECK_PAINT } from "./DECK_PAINT";
import { DECK_PLATE } from "./DECK_PLATE";
import { DECK_RAIL_PAINT } from "./DECK_RAIL_PAINT";
import { DECK_UNITS } from "./DECK_UNITS";
import type { IBarRow } from "./IBarRow";
import type { IBoxRow } from "./IBoxRow";
import { declareBars } from "./declareBars";
import { declareBoxes } from "./declareBoxes";

/** A stretch of weather deck with a guardrail along each side. */
export function createDeckArchetype(
  params: AutoMovieArchetypeDeck.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDeck.Affordance,
  AutoMovieArchetypeDeck.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeDeck.Dimension
  >({
    family: "deck",
    units: DECK_UNITS,
    seed,
    fixed: params,
    bands: DECK_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareDeck(dimensions.value, params));
}

function declareDeck(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeDeck.Dimension>,
  { length, beam, id }: AutoMovieArchetypeDeck.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDeck.Affordance,
  AutoMovieArchetypeDeck.Dimension
> {
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDeck.Dimension, number>
  >;
  // The fewest lower rails that keep every opening inside its bound, evenly
  // from the lowest up to the toprail's underside.
  const rise: number = d.height - d.toprail - d.lowest;
  const rails: number = Math.ceil(rise / (d.rail + d.opening));
  const post: number = d.height - d.toprail / 2;
  const sides = [
    { side: "left", edge: "max", sign: 1 },
    { side: "right", edge: "min", sign: -1 },
  ] as const;

  const boxes: IBoxRow[] = [
    {
      id: "plate",
      size: [beam, DECK_PLATE, length],
      on: { part: null },
      by: { y: "max" },
      color: DECK_PAINT,
      surface: "steel",
    },
    ...sides.map(
      ({ side, edge }): IBoxRow => ({
        id: `stanchion-${side}`,
        size: [d.breadth, post, d.thickness],
        on: { part: null },
        by: { x: edge, y: "min" },
        color: DECK_RAIL_PAINT,
        surface: "steel",
      }),
    ),
  ];
  const bars: IBarRow[] = sides.flatMap(({ side, edge, sign }): IBarRow[] =>
    [
      {
        id: `toprail-${side}`,
        radius: d.toprail / 2,
        y: post,
        // The tube's wall as a share of the solid bar it is drawn as.
        density: 1 - (1 - (2 * d.wall) / d.toprail) ** 2,
      },
      ...Array.from({ length: rails }, (_, index) => ({
        id: `rail-${side}-${index + 1}`,
        radius: d.rail / 2,
        y: d.lowest + d.rail / 2 + (index * rise) / rails,
        density: 1,
      })),
    ].map(
      ({ id: rail, radius, y, density }): IBarRow => ({
        id: rail,
        radius,
        from: {
          part: "plate",
          align: { x: edge, y: "max", z: "min" },
          offset: { x: (-sign * d.breadth) / 2, y },
        },
        to: {
          part: "plate",
          align: { x: edge, y: "max", z: "max" },
          offset: { x: (-sign * d.breadth) / 2, y },
        },
        color: DECK_RAIL_PAINT,
        surface: "steel",
        density,
      }),
    ),
  );
  const placed = declareBoxes(boxes);
  return {
    id,
    name: "deck",
    dimensions,
    parts: [...placed.parts, ...declareBars(bars)],
    connections: placed.connections,
    // The fewest stanchions that keep every bay inside the spacing, evenly from
    // end to end of the plate.
    repeats: sides.map(
      ({ side, edge }): IAutoMovieModelRepeat => ({
        parts: [`stanchion-${side}`],
        at: { part: "plate", align: { x: edge, y: "max", z: "min" } },
        course: {
          type: "line",
          along: "z",
          align: "min",
          length,
          space: "between",
        },
        spacing: d.spacing,
      }),
    ),
    sites: [
      ...sides.map(({ side }) => ({
        id: `${side}Rail` as const,
        kind: "bar" as const,
        symmetry: "round" as const,
        at: {
          part: `toprail-${side}`,
          axes: "model" as const,
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
        grip: "power" as const,
        aperture: d.toprail,
        length,
      })),
      {
        id: "deck",
        kind: "surface",
        at: { part: "plate", align: { y: "max" } },
        width: beam - 2 * d.breadth,
        depth: length,
      },
    ],
    physics: { density: AutoMovieArchetypeDensity.STEEL, material: "steel" },
  };
}
