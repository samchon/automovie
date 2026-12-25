import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTransitionRack } from "../../models/sport/equipment/AutoMovieArchetypeTransitionRack";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

/** A level bar along X on an A-frame at each end. */
export function declareTransitionRack(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeTransitionRack.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTransitionRack.Affordance,
  Dimension
> {
  const colors = { ...SPORT_COLORS.transitionRack, ...params.colors };
  const length = quantity<Dimension>("length");
  const bar = quantity<Dimension>("barDiameter");
  const radius = scaled(0.5, bar);
  const leg = scaled(0.5, quantity<Dimension>("legDiameter"));
  const axis = difference(quantity<Dimension>("height"), radius);
  const ends = [
    { name: "left", end: "min" },
    { name: "right", end: "max" },
  ] as const;
  // Each leg runs from the bar's end toward a floor point fore or aft and ends in
  // a round cap whose centre lies one radius up.
  const legs = [
    { name: "front", side: 1 },
    { name: "back", side: -1 },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "transitionRack",
    name: "transition rack",
    draw,
    // The legs end in the bar's axis.
    fits: [
      {
        parts: ["bar", ...ends.flatMap(({ name }) => legs.map(({ name: way }) => `${name}-${way}`))],
        depth: { operator: "max", left: radius, right: leg },
      },
    ],
    parts: [
      {
        id: "bar",
        color: colors.frame,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: scaled(-0.5, length), y: axis } },
          to: { part: null, offset: { x: scaled(0.5, length), y: axis } },
        },
      },
      ...ends.flatMap(({ name, end }) =>
        legs.map(
          (
            { name: way, side },
          ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
            id: `${name}-${way}`,
            color: colors.frame,
            shape: {
              type: "strut",
              radius: leg,
              round: true,
              from: {
                part: null,
                cast: {
                  from: { part: "bar", align: { y: end } },
                  toward: {
                    x: 0,
                    y: scaled(-1, axis),
                    z: scaled(side, quantity<Dimension>("spread")),
                  },
                  stop: { plane: { part: null, offset: { y: leg } } },
                },
              },
              // The bar runs along X, so its own `y` ends are its two ends.
              to: { part: "bar", align: { y: end } },
            },
          }),
        ),
      ),
    ],
    sites: touching([
      {
        id: "bar",
        at: {
          part: "bar",
          axes: "model",
          offset: { y: radius },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        width: length,
        depth: bar,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}

type Dimension = AutoMovieArchetypeTransitionRack.Dimension;
