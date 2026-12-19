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
    { name: "left", x: left },
    { name: "right", x: right },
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
      ...ends.flatMap(({ name: end, x }) =>
        legs.map(
          ({ name: leg, z }): IAutoMovieModelElement => ({
            id: `${end}-${leg}`,
            color: TRANSITION_RACK_STEEL,
            shape: {
              type: "strut",
              radius,
              round: true,
              from: {
                part: null,
                cast: {
                  from: { part: null, offset: { x, y: axis } },
                  toward: { x: 0, y: drop, z },
                  stop: { plane: { part: null, offset: { y: radius } } },
                },
              },
              to: { part: null, offset: { x, y: axis } },
            },
          }),
        ),
      ),
    ],
    sites: [
      {
        id: "bar",
        kind: "surface",
        at: { part: null, offset: { y: height } },
        width: length,
        depth: TRANSITION_RACK_BAR,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
