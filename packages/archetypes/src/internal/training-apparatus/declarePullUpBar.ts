import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypePullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";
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
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypePullUpBar.Dimension, number>
  >;
  const { height, length, diameter, mass } = values;
  // A place along the bar: a share of its length, and a gap beyond that.
  const along = (factor: number, gap: number = 0): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { length: 1 } }, { factor: gap }] },
      values,
    );
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1 / 2, powers: { diameter: 1 } }] },
    values,
  );
  const uprights = [
    { name: "left", x: along(1 / 2, PULL_UP_BAR_UPRIGHT) },
    { name: "right", x: along(-1 / 2, -PULL_UP_BAR_UPRIGHT) },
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
          radius,
          from: { part: null, offset: { x: along(-1 / 2), y: height } },
          to: { part: null, offset: { x: along(1 / 2), y: height } },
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
