import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../architecture/building/AutoMovieArchetypeEscalator";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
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
      incline: { value: `${incline}`, options: inclinesEscalator(speed) },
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
  const level: number =
    speed === "0.75" ? 4 : speed === "0.65" || d.rise > 6 ? 3 : 2;
  const flat: number = level * ESCALATOR_PITCH;
  const rail: number = d.width / 2 + ESCALATOR_RAIL_OFFSET;
  // The upper transition's centre stands its radius below the rise and off the
  // inclined run, on the line that runs both radii off the lower one's centre.
  const centre: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: {
        part: null,
        offset: { y: d.lowerRadius, z: flat },
        turn: { x: 90 - d.incline },
        reach: { z: d.lowerRadius + d.upperRadius },
      },
      stop: { plane: { part: null, offset: { y: d.rise - d.upperRadius } } },
    },
  };
  // A point beside the lower steps and the upper steps, metres along each.
  const low =
    (z: number): Place =>
    (x, y) => ({ part: null, offset: { x, y, z } });
  const high =
    (z: number): Place =>
    (x, y) => ({ ...centre, offset: { x, y: d.upperRadius + y, z } });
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
      size: [2 * rail, ESCALATOR_PLATE, ESCALATOR_LANDING],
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
          shape: {
            type: "loft",
            outer: [from, to].map((at) => [
              at(-d.width / 2, 0),
              at(d.width / 2, 0),
              at(d.width / 2, -ESCALATOR_PLATE),
              at(-d.width / 2, -ESCALATOR_PLATE),
            ]),
          },
          color: "#4b5058",
        }),
      ),
      ...declareBars(
        sides.flatMap(([side, sign]) =>
          runs.map(({ run, from, to }) => ({
            id: `${side}${run}Rail`,
            radius: 0.04,
            from: from(sign * rail, d.handrail),
            to: to(sign * rail, d.handrail),
            color: "#111111",
          })),
        ),
      ),
    ],
    connections: landings.connections,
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
