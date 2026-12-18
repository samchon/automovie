import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeDensity } from "../../core/AutoMovieArchetypeDensity";
import type { AutoMovieArchetypeDeck } from "../../vehicles/water/AutoMovieArchetypeDeck";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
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
  const errors: IAutoMovieArchetypeError[] = [
    ...(dimensions.success ? [] : dimensions.errors),
    ...admitDeckSite(
      params,
      dimensions.success ? dimensions.value.values.breadth : undefined,
    ),
  ];
  if (!dimensions.success || errors.length !== 0)
    return { success: false, value: null, errors };
  return AutoMovieArchetype.compile(declareDeck(dimensions.value, params));
}

/**
 * The ship's length and beam have no band, so they are admitted here: a length
 * that is positive and a beam wider than the two stanchions.
 */
function admitDeckSite(
  { length, beam }: AutoMovieArchetypeDeck.IParams,
  breadth: number | undefined,
): IAutoMovieArchetypeError[] {
  const errors: IAutoMovieArchetypeError[] = [];
  if (!AutoMovieCoreModelCompiler.fits(length, { minimum: 0, open: "minimum" }))
    errors.push(
      createArchetypeError({
        kind: "parameter",
        archetype: "deck",
        axis: "length",
        value: length,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
        },
        reason: `a deck of ${length} m has no length`,
        fix: "give the stretch of deck's length in metres",
      }),
    );
  const stanchions: number | undefined =
    breadth === undefined ? undefined : sumArchetypeTerms([2, breadth]);
  if (
    !AutoMovieCoreModelCompiler.fits(
      beam,
      stanchions === undefined ? {} : { minimum: stanchions, open: "minimum" },
    )
  )
    errors.push(
      createArchetypeError({
        kind: "parameter",
        archetype: "deck",
        axis: "beam",
        value: beam,
        feasible:
          stanchions === undefined
            ? null
            : {
                kind: "range",
                minimum: stanchions,
                maximum: null,
                open: "minimum",
                unit: "m",
              },
        reason: "the beam leaves no room between the two stanchions",
        fix: "give the ship's beam, wider than its two stanchions",
      }),
    );
  return errors;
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
  // The lower rails run from the lowest up to the toprail's underside.
  const rise: number = sumArchetypeTerms(
    [1, d.height],
    [-1, d.toprail],
    [-1, d.lowest],
  );
  const post: number = sumArchetypeTerms([1, d.height], [-0.5, d.toprail]);
  const toprail: number = sumArchetypeTerms([0.5, d.toprail]);
  const rail: number = sumArchetypeTerms([0.5, d.rail]);
  const lowest: number = sumArchetypeTerms([1, d.lowest], [1, rail]);
  const step: number = sumArchetypeTerms([1, d.rail], [1, d.opening]);
  const clear: number = sumArchetypeTerms([1, beam], [-2, d.breadth]);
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
        radius: toprail,
        y: post,
        // The tube's wall as a share of the solid bar it is drawn as.
        density: AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 4, powers: { wall: 1, toprail: -1 } },
              { factor: -4, powers: { wall: 2, toprail: -2 } },
            ],
          },
          { wall: d.wall, toprail: d.toprail },
        ),
      },
    ].map(
      ({ id: rail, radius, y, density }): IBarRow => ({
        id: rail,
        radius,
        from: {
          part: "plate",
          align: { x: edge, y: "max", z: "min" },
          offset: { x: sumArchetypeTerms([-0.5 * sign, d.breadth]), y },
        },
        to: {
          part: "plate",
          align: { x: edge, y: "max", z: "max" },
          offset: { x: sumArchetypeTerms([-0.5 * sign, d.breadth]), y },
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
    parts: [
      ...placed.parts,
      ...declareBars(bars),
      ...sides.map(
        ({ side }): IAutoMovieModelElement => ({
          id: `rail-${side}`,
          shape: {
            type: "strut",
            radius: rail,
            from: { part: null },
            to: { part: null, offset: { z: length } },
          },
          color: DECK_RAIL_PAINT,
          surface: "steel",
        }),
      ),
    ],
    connections: placed.connections,
    repeats: [
      // The fewest stanchions that keep every bay inside the spacing, evenly
      // from end to end of the plate.
      ...sides.map(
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
          spacing: { most: d.spacing },
        }),
      ),
      // The fewest lower rails that keep every opening inside its bound, one
      // step apart from the lowest up to the toprail's underside, none at the
      // top where the toprail stands.
      ...sides.map(
        ({ side, edge, sign }): IAutoMovieModelRepeat => ({
          parts: [`rail-${side}`],
          at: {
            part: "plate",
            align: { x: edge, y: "max", z: "min" },
            offset: {
              x: sumArchetypeTerms([-0.5 * sign, d.breadth]),
              y: lowest,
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
        width: clear,
        depth: length,
      },
    ],
    physics: { density: AutoMovieArchetypeDensity.STEEL, material: "steel" },
  };
}
