import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTransitionRack } from "../../models/sport/equipment/AutoMovieArchetypeTransitionRack";
import { TRANSITION_RACK_BAR } from "./TRANSITION_RACK_BAR";
import { TRANSITION_RACK_STEEL } from "./TRANSITION_RACK_STEEL";

/** A level bar along X on an A-frame at each end. */
export function declareTransitionRack(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeTransitionRack.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTransitionRack.Affordance,
  AutoMovieArchetypeTransitionRack.Dimension
> {
  const { length, height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeTransitionRack.Dimension, number>
  >;
  const radius: number = TRANSITION_RACK_BAR / 2;
  const axis: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { height: 1 } }, { factor: -radius }] },
    { height },
  );
  const drop: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -1, powers: { height: 1 } }, { factor: radius }] },
    { height },
  );
  const left: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -0.5, powers: { length: 1 } }] },
    { length },
  );
  const right: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { length: 1 } }] },
    { length },
  );
  const ends = [
    { name: "left", end: "min" },
    { name: "right", end: "max" },
  ] as const;
  // Each leg runs from the bar's end toward a floor point 0.4 m fore or aft and
  // ends in a round cap whose centre lies one radius up that line.
  const legs = [
    { name: "front", z: 0.4 },
    { name: "back", z: -0.4 },
  ] as const;
  return {
    id,
    name: "transition rack",
    dimensions,
    parts: [
      {
        id: "bar",
        color: TRANSITION_RACK_STEEL,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: left, y: axis } },
          to: { part: null, offset: { x: right, y: axis } },
        },
      },
      ...ends.flatMap(({ name: side, end }) =>
        legs.map(
          ({ name: leg, z }): IAutoMovieModelElement => ({
            id: `${side}-${leg}`,
            color: TRANSITION_RACK_STEEL,
            shape: {
              type: "strut",
              radius,
              round: true,
              from: {
                part: null,
                cast: {
                  from: { part: "bar", align: { y: end } },
                  toward: { x: 0, y: drop, z },
                  stop: { plane: { part: null, offset: { y: radius } } },
                },
              },
              // The bar runs along X, so its own `y` ends are its two ends.
              to: { part: "bar", align: { y: end } },
            },
          }),
        ),
      ),
    ],
    sites: [
      {
        id: "bar",
        kind: "surface",
        at: {
          part: "bar",
          axes: "model",
          offset: { y: radius },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        width: length,
        depth: TRANSITION_RACK_BAR,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
