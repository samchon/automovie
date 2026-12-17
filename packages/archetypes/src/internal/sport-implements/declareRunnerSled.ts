import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeRunnerSled } from "../../sport/equipment/AutoMovieArchetypeRunnerSled";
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
  const run: number = length - RUNNER_SLED_NOSE;
  const underside: number = height - RUNNER_SLED_DECK;
  const sides = [
    { name: "left", x: width / 2 - RUNNER_SLED_INSET },
    { name: "right", x: RUNNER_SLED_INSET - width / 2 },
  ] as const;
  const knees = sides.flatMap((side) =>
    [15, 50, 85].map((percent) => ({
      name: `${side.name}Knee${percent}`,
      runner: `${side.name}Runner`,
      z: (percent / 100) * run,
    })),
  );
  return {
    id,
    name: `runner sled ${dimensions.choices.model}`,
    dimensions,
    parts: [
      ...sides.flatMap(({ name, x }): IAutoMovieModelElement[] => [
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
            to: { part: null, offset: { x, y: underside, z: length / 2 } },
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
            height: underside - RUNNER_SLED_RUNNER_HEIGHT,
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
        ({ name, x }): IAutoMovieModelConnection => ({
          parent: { part: null, offset: { x, z: -length / 2 } },
          child: { part: `${name}Runner`, align: { y: "min", z: "min" } },
        }),
      ),
      ...knees.map(
        ({ name, runner, z }): IAutoMovieModelConnection => ({
          parent: {
            part: runner,
            align: { y: "max", z: "min" },
            offset: { z },
          },
          child: { part: name, align: { y: "min" } },
        }),
      ),
      {
        parent: { part: null, offset: { y: height, z: -length / 2 } },
        child: { part: "deck", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: null, offset: { y: height, z: length / 2 } },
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
