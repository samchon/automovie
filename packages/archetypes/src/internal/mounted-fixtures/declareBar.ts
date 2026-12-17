import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBar } from "../../architecture/structure/AutoMovieArchetypeBar";
import { BAR_GAP } from "./BAR_GAP";
import type { IBarChoices } from "./IBarChoices";

/**
 * A level round bar whose top is at `height`, held at both ends by a post to
 * the floor or, for a grab bar, by a stub back to the wall.
 */
export function declareBar(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBar.Dimension,
    IBarChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBar.Affordance,
  AutoMovieArchetypeBar.Dimension
> {
  const { height, diameter, length, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBar.Dimension, number>
  >;
  const { kind } = dimensions.choices;
  const radius: number = diameter / 2;
  const y: number = height - radius;
  const ends = [
    { id: "support-left", end: "max", x: length / 2 },
    { id: "support-right", end: "min", x: -length / 2 },
  ] as const;
  return {
    id,
    name: NAMES[kind],
    dimensions,
    parts: [
      {
        id: "bar",
        color: "#8a8d91",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: -length / 2, y } },
          to: { part: null, offset: { x: length / 2, y } },
        },
      },
      ...ends.map(
        ({ id: support, end, x }): IAutoMovieModelElement => ({
          id: support,
          color: "#55595f",
          shape: {
            type: "strut",
            radius: kind === "grab" ? radius : 0.025,
            from: { part: "bar", align: { y: end } },
            to:
              kind === "grab"
                ? {
                    part: "bar",
                    align: { y: end },
                    axes: "model",
                    offset: { z: -BAR_GAP - radius },
                  }
                : { part: null, offset: { x } },
          },
        }),
      ),
    ],
    sites: [
      {
        id: "bar",
        kind: "bar",
        symmetry: "round",
        grip: "power",
        at: {
          part: "bar",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        aperture: diameter,
        length,
      },
    ],
    physics: { mass, material: "steel" },
  };
}

const NAMES: Readonly<Record<AutoMovieArchetypeBar.Kind, string>> = {
  high: "high bar",
  grab: "grab bar",
  rail: "rail",
};
