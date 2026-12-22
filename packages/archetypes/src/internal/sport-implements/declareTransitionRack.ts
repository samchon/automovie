import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTransitionRack } from "../../models/sport/equipment/AutoMovieArchetypeTransitionRack";
import { TRANSITION_RACK_STEEL } from "./TRANSITION_RACK_STEEL";

/** A level bar along X on an A-frame at each end. */
export function declareTransitionRack(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeTransitionRack.Dimension>,
  params: AutoMovieArchetypeTransitionRack.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTransitionRack.Affordance,
  AutoMovieArchetypeTransitionRack.Dimension
> {
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const radius: number = params.barDiameter / 2;
  const axis = ({ operator: "+", left: height, right: -radius } as const);
  const drop = ({ operator: "+", left: { operator: "*", left: height, right: -1 }, right: radius } as const);
  const left = ({ operator: "*", left: length, right: -0.5 } as const);
  const right = ({ operator: "*", left: length, right: 0.5 } as const);
  const ends = [
    { name: "left", end: "min" },
    { name: "right", end: "max" },
  ] as const;
  // Each leg runs from the bar's end toward a floor point an authored 0.4 m fore
  // or aft and ends in a round cap whose centre lies one radius up that line.
  const legs = [
    { name: "front", z: 0.4 },
    { name: "back", z: -0.4 },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "transitionRack",
    name: "transition rack",
    draw,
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
          ({ name: leg, z }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeTransitionRack.Dimension> => ({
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
        depth: params.barDiameter,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
