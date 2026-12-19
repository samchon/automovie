import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelLaw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { BASKETBALL_HOOP_ARC_RODS } from "./BASKETBALL_HOOP_ARC_RODS";
import { BASKETBALL_HOOP_BOARD_BELOW_RING } from "./BASKETBALL_HOOP_BOARD_BELOW_RING";
import { BASKETBALL_HOOP_RING_RODS } from "./BASKETBALL_HOOP_RING_RODS";
import { GOAL_BUILD_NAMES } from "./GOAL_BUILD_NAMES";

/** A backboard facing +Z with a bracket that holds a level ring before it. */
export function declareBasketballHoop(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeGoal.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBasketballHoop.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBasketballHoop.Dimension, number>
  >;
  const { width, board, thickness, bar, offset, mass } = values;
  /** A sum of drawn figures and constants, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeBasketballHoop.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  // The rods' middles stand half a rod's thickness below the ring's height.
  const level: number = sum(
    { factor: 1, powers: { height: 1 } },
    { factor: -0.5, powers: { bar: 1 } },
  );
  // The circle through the rods' middles clears the inside by half a rod.
  const around: number = sum(
    { factor: 0.5, powers: { ring: 1 } },
    { factor: 0.5, powers: { bar: 1 } },
  );
  const rod: number = sum({ factor: 0.5, powers: { bar: 1 } });
  const opening: number = sum({ factor: 0.5, powers: { ring: 1 } });
  const reach: number = sum(
    { factor: 1, powers: { offset: 1 } },
    { factor: 0.5, powers: { ring: 1 } },
  );
  const foot: number = sum(
    { factor: 1, powers: { height: 1 } },
    { factor: -BASKETBALL_HOOP_BOARD_BELOW_RING },
  );
  /** The ring's turn, degrees, `rods` rod sectors on from `start`. */
  const turn = (start: number, rods: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { start: 1 } },
          { factor: 360, powers: { rods: 1, ring: -1 } },
        ],
      },
      { start, rods, ring: BASKETBALL_HOOP_RING_RODS },
    );
  const grips = [
    { name: "rim", turn: 0 },
    { name: "rimLeft", turn: turn(0, -BASKETBALL_HOOP_ARC_RODS) },
    { name: "rimRight", turn: turn(0, BASKETBALL_HOOP_ARC_RODS) },
  ] as const;
  return {
    id,
    name: GOAL_BUILD_NAMES.basketballHoop,
    dimensions,
    parts: [
      {
        id: "backboard",
        color: "#e8f1f5",
        shape: { type: "box", width, height: board, depth: thickness },
      },
      {
        id: "bracket",
        color: "#d9531e",
        shape: {
          type: "strut",
          radius: rod,
          from: { part: null, offset: { y: level } },
          to: { part: null, offset: { y: level, z: offset } },
        },
      },
      {
        // The rods' middles lie on the circle, the first at the front.
        id: "ring",
        color: "#d9531e",
        shape: {
          type: "torus",
          radius: around,
          tube: rod,
          segments: BASKETBALL_HOOP_RING_RODS,
          arc: { from: turn(90, -0.5), to: turn(450, -0.5) },
          radii: "face",
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: foot } },
        child: { part: "backboard", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: null, offset: { y: level, z: reach } },
        child: { part: "ring" },
      },
    ],
    sites: [
      ...grips.map(
        ({
          name,
          turn,
        }): IAutoMovieModelSite<AutoMovieArchetypeBasketballHoop.Affordance> => ({
          id: name,
          kind: "bar",
          symmetry: "round",
          // On its rod's middle, +Y out from the ring's centre. The rod's
          // straight run gives the bar's length.
          at: {
            part: "ring",
            turn: { x: 90, z: turn },
            reach: { y: around },
          },
          grip: "hook",
          aperture: bar,
        }),
      ),
      {
        id: "board",
        kind: "surface",
        at: {
          part: "backboard",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: board,
      },
      {
        id: "rimOpening",
        kind: "circular-aperture",
        at: { part: "ring" },
        radius: opening,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
