import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { ESCALATOR_BANDS } from "./ESCALATOR_BANDS";
import { ESCALATOR_LANDING } from "./ESCALATOR_LANDING";
import { ESCALATOR_PITCH } from "./ESCALATOR_PITCH";
import { ESCALATOR_PLATE } from "./ESCALATOR_PLATE";
import { ESCALATOR_RAIL_OFFSET } from "./ESCALATOR_RAIL_OFFSET";
import { ESCALATOR_UNITS } from "./ESCALATOR_UNITS";
import { inclinesEscalator } from "./inclinesEscalator";

/** A place across the step band and above the steps, metres. */
type Place = (x: number, y: number) => IAutoMovieModelAnchor;

interface IChoices {
  incline: `${AutoMovieArchetypeEscalator.Incline}`;
  speed?: `${AutoMovieArchetypeEscalator.Speed}`;
}

/** An escalator's landings, step band and handrails between two floors. */
export function createEscalatorArchetype(
  params: AutoMovieArchetypeEscalator.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeEscalator.Affordance,
  AutoMovieArchetypeEscalator.Dimension
> {
  const { incline = 30, speed = 0.5, id, ...fixed } = params;
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeEscalator.Dimension,
    IChoices
  >({
    family: "escalator",
    units: ESCALATOR_UNITS,
    seed,
    fixed,
    bands: ESCALATOR_BANDS,
    choices: {
      incline: {
        value: `${incline}`,
        options: inclinesEscalator(speed, fixed.rise),
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareEscalator(dimensions.value, id));
}

function declareEscalator(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeEscalator.Dimension,
    IChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeEscalator.Affordance,
  AutoMovieArchetypeEscalator.Dimension
> {
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeEscalator.Dimension, number>
  >;
  // EN 115-1 as KONE 5.7 and 5.9 state it: two horizontal steps at 0.5 m/s up to a 6 m
  // rise, three up to 0.65 m/s or above a 6 m rise, four above 0.65 m/s.
  const { speed } = dimensions.choices;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  // Two steps, one more above 0.6 m/s or above a 6 m rise, counted once, and
  // one more above 0.7 m/s.
  const level: number = law(
    [
      { factor: 2 },
      { factor: 1, above: { speed: 0.6 } },
      { factor: 1, above: { rise: 6 } },
      { factor: -1, above: { speed: 0.6, rise: 6 } },
      { factor: 1, above: { speed: 0.7 } },
    ],
    { speed: Number(speed), rise: d.rise },
  );
  const flat: number = law(
    [{ factor: ESCALATOR_PITCH, powers: { level: 1 } }],
    { level },
  );
  const rail: number = law(
    [
      { factor: 0.5, powers: { width: 1 } },
      { factor: ESCALATOR_RAIL_OFFSET },
    ],
    { width: d.width },
  );
  const side: number = law([{ factor: 0.5, powers: { width: 1 } }], {
    width: d.width,
  });
  const otherSide: number = law([{ factor: -0.5, powers: { width: 1 } }], {
    width: d.width,
  });
  const across: number = law([{ factor: 2, powers: { rail: 1 } }], { rail });
  // The upper transition's centre stands its radius below the rise and off the
  // inclined run, on the line that runs both radii off the lower one's centre.
  const centre: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: {
        part: null,
        offset: { y: d.lowerRadius, z: flat },
        turn: {
          x: law([{ factor: 90 }, { factor: -1, powers: { incline: 1 } }], {
            incline: d.incline,
          }),
        },
        reach: {
          z: law(
            [
              { factor: 1, powers: { lowerRadius: 1 } },
              { factor: 1, powers: { upperRadius: 1 } },
            ],
            { lowerRadius: d.lowerRadius, upperRadius: d.upperRadius },
          ),
        },
      },
      stop: {
        plane: {
          part: null,
          offset: {
            y: law(
              [
                { factor: 1, powers: { rise: 1 } },
                { factor: -1, powers: { upperRadius: 1 } },
              ],
              { rise: d.rise, upperRadius: d.upperRadius },
            ),
          },
        },
      },
    },
  };
  // A point beside the lower steps and the upper steps, metres along each.
  const low =
    (z: number): Place =>
    (x, y) => ({ part: null, offset: { x, y, z } });
  const high =
    (z: number): Place =>
    (x, y) => ({
      ...centre,
      offset: {
        x,
        y: law(
          [
            { factor: 1, powers: { upperRadius: 1 } },
            { factor: 1, powers: { above: 1 } },
          ],
          { upperRadius: d.upperRadius, above: y },
        ),
        z,
      },
    });
  const runs = [
    { run: "lower", from: low(0), to: low(flat) },
    { run: "incline", from: low(flat), to: high(0) },
    { run: "upper", from: high(0), to: high(flat) },
  ];
  const landings = declareBoxes(
    (
      [
        ["lowerLanding", low(0), "max"],
        ["upperLanding", high(flat), "min"],
      ] as const
    ).map(([landing, at, comb]) => ({
      id: landing,
      size: [across, ESCALATOR_PLATE, ESCALATOR_LANDING],
      on: at(0, 0),
      by: { y: "max", z: comb },
      color: "#8a8f96",
    })),
  );
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  return {
    id,
    name: "escalator",
    dimensions,
    derived: { level },
    parts: [
      ...landings.parts,
      ...runs.map(
        ({ run, from, to }): IAutoMovieModelElement => ({
          id: `${run}Steps`,
          // The incline meets the level runs vertically, not square to the slope.
          shape: run === "incline"
            ? {
                type: "loft",
                outer: [from, to].map((at) => [
                  at(otherSide, 0),
                  at(side, 0),
                  at(side, -ESCALATOR_PLATE),
                  at(otherSide, -ESCALATOR_PLATE),
                ]),
              }
            : { type: "box", width: d.width, height: ESCALATOR_PLATE, depth: flat },
          color: "#4b5058",
        }),
      ),
      ...declareBars(
        sides.flatMap(([side, sign]) => {
          const x: number = law([{ factor: sign, powers: { rail: 1 } }], {
            rail,
          });
          return runs.map(({ run, from, to }) => ({
            id: `${side}${run}Rail`,
            radius: 0.04,
            from: from(x, d.handrail),
            to: to(x, d.handrail),
            color: "#111111",
          }));
        }),
      ),
    ],
    connections: [
      ...landings.connections,
      ...runs.filter(({ run }) => run !== "incline").map(
        ({ run, from }): IAutoMovieModelConnection => ({
          parent: from(0, 0),
          child: { part: `${run}Steps`, align: { y: "max", z: "min" } },
        }),
      ),
    ],
    sites: [
      ...(["lowerLanding", "upperLanding"] as const).map(
        (landing) =>
          ({
            id: landing,
            kind: "surface",
            at: { part: landing, align: { y: "max" } },
            width: d.width,
            depth: ESCALATOR_LANDING,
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
              part: `${side}lowerRail`,
              axes: "model",
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            length: flat,
            aperture: 0.08,
          }) as const,
      ),
    ],
    physics: { mass: d.mass, material: "steel" },
  };
}
