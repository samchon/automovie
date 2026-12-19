import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";
import { RUNNER_SLED_BAR } from "./RUNNER_SLED_BAR";
import { RUNNER_SLED_DECK } from "./RUNNER_SLED_DECK";
import { RUNNER_SLED_INSET } from "./RUNNER_SLED_INSET";
import { RUNNER_SLED_KNEE } from "./RUNNER_SLED_KNEE";
import { RUNNER_SLED_NOSE } from "./RUNNER_SLED_NOSE";
import { RUNNER_SLED_RUNNER } from "./RUNNER_SLED_RUNNER";
import { RUNNER_SLED_RUNNER_HEIGHT } from "./RUNNER_SLED_RUNNER_HEIGHT";
import { RUNNER_SLED_SEAT } from "./RUNNER_SLED_SEAT";

/**
 * Two steel runners that curl up at the front, three knees on each, the birch
 * deck on the knees and the steering bar across the curls.
 */
export function declareRunnerSled(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeRunnerSled.Dimension,
    { model: AutoMovieArchetypeRunnerSled.Model }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRunnerSled.Affordance,
  AutoMovieArchetypeRunnerSled.Dimension
> {
  const { length, width, height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeRunnerSled.Dimension, number>
  >;
  const red: string = "#b3261e";
  const birch: string = "#d8b98a";
  const run: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -RUNNER_SLED_NOSE },
      ],
    },
    { length },
  );
  const knee: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { height: 1 } },
        { factor: -(RUNNER_SLED_DECK + RUNNER_SLED_RUNNER_HEIGHT) },
      ],
    },
    { height },
  );
  const floor: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -1, powers: { height: 1 } }] },
    { height },
  );
  const tail: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -0.5, powers: { length: 1 } }] },
    { length },
  );
  const nose: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { length: 1 } }] },
    { length },
  );
  // Each runner stands an inset in from an end of the deck's width.
  const sides = [
    { name: "left", end: "max", in: -1 },
    { name: "right", end: "min", in: 1 },
  ] as const;
  const knees = sides.flatMap((side) =>
    [15, 50, 85].map((percent) => ({
      name: `${side.name}Knee${percent}`,
      runner: `${side.name}Runner`,
      share: percent / 100,
    })),
  );
  return {
    id,
    name: `runner sled ${dimensions.choices.model}`,
    dimensions,
    parts: [
      ...sides.flatMap(({ name, end, in: inset }): IAutoMovieModelElement[] => [
        {
          id: `${name}Runner`,
          color: red,
          surface: "steel",
          shape: {
            type: "box",
            width: RUNNER_SLED_RUNNER,
            height: RUNNER_SLED_RUNNER_HEIGHT,
            depth: run,
          },
        },
        {
          id: `${name}Curl`,
          color: red,
          shape: {
            type: "strut",
            radius: RUNNER_SLED_RUNNER / 2,
            from: { part: `${name}Runner`, align: { z: "max" } },
            to: {
              part: "steeringBar",
              align: { x: end, y: "min", z: "max" },
              offset: { x: inset * RUNNER_SLED_INSET },
            },
          },
        },
      ]),
      ...knees.map(
        ({ name }): IAutoMovieModelElement => ({
          id: name,
          color: red,
          shape: {
            type: "box",
            width: RUNNER_SLED_RUNNER,
            height: knee,
            depth: RUNNER_SLED_KNEE,
          },
        }),
      ),
      {
        id: "deck",
        color: birch,
        surface: "wood",
        shape: { type: "box", width, height: RUNNER_SLED_DECK, depth: run },
      },
      {
        id: "steeringBar",
        color: birch,
        surface: "wood",
        shape: {
          type: "box",
          width,
          height: RUNNER_SLED_DECK,
          depth: RUNNER_SLED_BAR,
        },
      },
    ],
    connections: [
      ...sides.map(
        ({ name, end, in: inset }): IAutoMovieModelConnection => ({
          parent: {
            part: "deck",
            align: { x: end, y: "max", z: "min" },
            offset: { x: inset * RUNNER_SLED_INSET, y: floor },
          },
          child: { part: `${name}Runner`, align: { y: "min", z: "min" } },
        }),
      ),
      ...knees.map(
        ({ name, runner, share }): IAutoMovieModelConnection => ({
          parent: {
            part: runner,
            align: { y: "max", z: { share } },
          },
          child: { part: name, align: { y: "min" } },
        }),
      ),
      {
        parent: { part: null, offset: { y: height, z: tail } },
        child: { part: "deck", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: null, offset: { y: height, z: nose } },
        child: { part: "steeringBar", align: { y: "max", z: "max" } },
      },
    ],
    sites: [
      {
        id: "deck",
        kind: "surface",
        at: { part: "deck", align: { y: "max" } },
        width,
        depth: run,
      },
      {
        id: "leftRail",
        kind: "socket",
        at: {
          part: "deck",
          align: { x: "max", y: "max", z: "min" },
          offset: { z: RUNNER_SLED_SEAT },
        },
      },
      {
        id: "rightRail",
        kind: "socket",
        at: {
          part: "deck",
          align: { x: "min", y: "max", z: "min" },
          offset: { z: RUNNER_SLED_SEAT },
        },
      },
    ],
    physics: { mass, material: "wood" },
  };
}
