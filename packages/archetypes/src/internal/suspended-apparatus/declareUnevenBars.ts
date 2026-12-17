import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnevenBars } from "../../gym/AutoMovieArchetypeUnevenBars";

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
  // The norm measures the diagonal between the bars' inner sides.
  const separation: number = Math.sqrt(
    (diagonal + diameter) ** 2 - (highHeight - lowHeight) ** 2,
  );
  const ends = [
    { name: "right", x: -1.06 },
    { name: "left", x: 1.06 },
  ] as const;
  const bars = [
    { id: "lowBar", y: lowHeight - radius, z: -separation / 2 },
    { id: "highBar", y: highHeight - radius, z: separation / 2 },
  ] as const;
  return {
    id,
    name: "uneven bars",
    dimensions,
    parts: [
      ...ends.map(
        (end): IAutoMovieModelElement => ({
          id: `foot-${end.name}`,
          color: "#535969",
          shape: {
            type: "box",
            width: 0.14,
            height: 0.07,
            depth: separation + 0.55,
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
            from: { part: null, offset: { x: -length / 2, y: bar.y, z: bar.z } },
            to: { part: null, offset: { x: length / 2, y: bar.y, z: bar.z } },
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
                part: `foot-${end.name}`,
                align: { y: "max" },
                offset: { z: bar.z },
              },
              to: { part: bar.id, axes: "model", offset: { x: end.x } },
            },
          }),
        ),
      ]),
    ],
    connections: ends.map((end) => ({
      parent: { part: null, offset: { x: end.x } },
      child: { part: `foot-${end.name}`, align: { y: "min" } },
    })),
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
