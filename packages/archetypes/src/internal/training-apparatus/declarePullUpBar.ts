import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypePullUpBar } from "../../gym/AutoMovieArchetypePullUpBar";
import { PULL_UP_BAR_UPRIGHT } from "./PULL_UP_BAR_UPRIGHT";

/** A round bar along X, level between two uprights just outside its ends. */
export function declarePullUpBar(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypePullUpBar.Dimension,
    { kind: AutoMovieArchetypePullUpBar.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePullUpBar.Affordance,
  AutoMovieArchetypePullUpBar.Dimension
> {
  const { height, length, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypePullUpBar.Dimension, number>
  >;
  const uprights = [
    { name: "left", x: length / 2 + PULL_UP_BAR_UPRIGHT },
    { name: "right", x: -length / 2 - PULL_UP_BAR_UPRIGHT },
  ] as const;
  return {
    id,
    name: dimensions.choices.kind === "gym" ? "pull-up bar" : "horizontal bar",
    dimensions,
    parts: [
      {
        id: "bar",
        color: "#b8bcc2",
        shape: {
          type: "strut",
          radius: diameter / 2,
          from: { part: null, offset: { x: -length / 2, y: height } },
          to: { part: null, offset: { x: length / 2, y: height } },
        },
      },
      ...uprights.map(
        ({ name, x }): IAutoMovieModelElement => ({
          id: `upright-${name}`,
          color: "#5a5f66",
          shape: {
            type: "strut",
            radius: PULL_UP_BAR_UPRIGHT,
            from: { part: null, offset: { x } },
            to: { part: null, offset: { x, y: height } },
          },
        }),
      ),
    ],
    sites: [
      {
        id: "bar",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "bar",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        length,
        aperture: diameter,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
