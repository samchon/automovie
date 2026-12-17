import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnevenBars } from "../../gym/AutoMovieArchetypeUnevenBars";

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
  const { length, diameter, lowHeight, highHeight, diagonal, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeUnevenBars.Dimension, number>
    >;
  const radius: number = diameter / 2;
  // The high bar's axis stands over the origin and the low bar's axis at the
  // norm's diagonal from it, measured between the bars' inner sides.
  const high: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: highHeight - radius },
  };
  const low: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: { part: null, offset: { y: lowHeight - radius } },
      toward: { x: 0, y: 0, z: -1 },
      stop: { distance: diagonal + diameter, from: high },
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
    offset: { x },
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
    origin: { part: null, between: { from: high, to: low } },
    parts: [
      ...ends.map(
        (end): IAutoMovieModelElement => ({
          id: `foot-${end.name}`,
          color: "#535969",
          shape: {
            type: "plate",
            width: 0.14,
            thickness: FOOT,
            from: floor(low, end.x, -OVERHANG),
            to: floor(high, end.x, OVERHANG),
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
            from: at(bar.axis, -length / 2),
            to: at(bar.axis, length / 2),
          },
        },
        ...ends.map(
          (end): IAutoMovieModelElement => ({
            id: `${bar.id}-post-${end.name}`,
            color: "#8a9399",
            shape: {
              type: "strut",
              radius: 0.035,
              from: {
                part: null,
                cast: {
                  from: at(bar.axis, end.x),
                  toward: { x: 0, y: -1, z: 0 },
                  stop: { plane: { part: null, offset: { y: FOOT } } },
                },
              },
              to: at(bar.axis, end.x),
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
