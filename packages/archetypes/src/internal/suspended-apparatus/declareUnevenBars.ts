import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnevenBars } from "../../models/gym/AutoMovieArchetypeUnevenBars";

/** The feet's thickness, metres. */
const FOOT: number = 0.07;

/** How far a foot runs past each bar, metres. */
const OVERHANG: number = 0.275;

/** A low and a high bar whose inner diagonal decides how far apart they stand. */
export function declareUnevenBars(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeUnevenBars.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeUnevenBars.Affordance,
  AutoMovieArchetypeUnevenBars.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeUnevenBars.Dimension, number>
  >;
  const { length, diameter, mass } = values;
  /** A sum of drawn figures, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeUnevenBars.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const radius: number = sum({ factor: 0.5, powers: { diameter: 1 } });
  /** A bar's axis height, half its thickness under its drawn top. */
  const axis = (top: "lowHeight" | "highHeight"): number =>
    sum(
      { factor: 1, powers: { [top]: 1 } },
      { factor: -0.5, powers: { diameter: 1 } },
    );
  const end: number = sum({ factor: 0.5, powers: { length: 1 } });
  // The high bar's axis stands over the origin and the low bar's axis at the
  // norm's diagonal from it, measured between the bars' inner sides.
  const high: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: axis("highHeight") },
  };
  const low: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: { part: null, offset: { y: axis("lowHeight") } },
      toward: { x: 0, y: 0, z: -1 },
      stop: {
        distance: sum(
          { factor: 1, powers: { diagonal: 1 } },
          { factor: 1, powers: { diameter: 1 } },
        ),
        from: high,
      },
    },
  };
  const ends = [
    { name: "right", x: -1.06 },
    { name: "left", x: 1.06 },
  ] as const;
  const bars = [
    { id: "lowBar", axis: low },
    { id: "highBar", axis: high },
  ] as const;
  /** The bar's axis at one end's post, level with the bar. */
  const at = (axis: IAutoMovieModelAnchor, x: number): IAutoMovieModelAnchor => ({
    ...axis,
    offset: { ...axis.offset, x },
  });
  /** The floor under a bar's axis at one end's post, moved along the bars' line. */
  const floor = (
    axis: IAutoMovieModelAnchor,
    x: number,
    z: number = 0,
  ): IAutoMovieModelAnchor => ({
    part: null,
    cast: {
      from: at(axis, x),
      toward: { x: 0, y: -1, z: 0 },
      stop: { plane: { part: null } },
    },
    offset: { z },
  });
  return {
    id,
    name: "uneven bars",
    dimensions,
    origin: {
      part: "highBar",
      spread: { index: 0, count: 1, to: { part: "lowBar" }, space: "around" },
    },
    parts: [
      ...ends.map(
        (side): IAutoMovieModelElement => ({
          id: `foot-${side.name}`,
          color: "#535969",
          shape: {
            type: "plate",
            width: 0.14,
            thickness: FOOT,
            from: floor(low, side.x, -OVERHANG),
            to: floor(high, side.x, OVERHANG),
            lies: "above",
          },
        }),
      ),
      ...bars.flatMap((bar): IAutoMovieModelElement[] => [
        {
          id: bar.id,
          color: "#b8905d",
          shape: {
            type: "strut",
            radius,
            from: at(bar.axis, sum({ factor: -0.5, powers: { length: 1 } })),
            to: at(bar.axis, end),
          },
        },
        ...ends.map(
          (side): IAutoMovieModelElement => ({
            id: `${bar.id}-post-${side.name}`,
            color: "#8a9399",
            shape: {
              type: "strut",
              radius: 0.035,
              from: {
                part: null,
                cast: {
                  from: at(bar.axis, side.x),
                  toward: { x: 0, y: -1, z: 0 },
                  stop: { plane: { part: null, offset: { y: FOOT } } },
                },
              },
              to: at(bar.axis, side.x),
            },
          }),
        ),
      ]),
    ],
    sites: bars.map((bar) => ({
      id: bar.id,
      kind: "bar",
      symmetry: "round",
      at: {
        part: bar.id,
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 } },
      },
      length,
      aperture: diameter,
    })),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
