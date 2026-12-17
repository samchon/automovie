import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBench } from "../../gym/AutoMovieArchetypeBench";
import { BENCH_INSET } from "./BENCH_INSET";
import { BENCH_LEG } from "./BENCH_LEG";
import { BENCH_PAD } from "./BENCH_PAD";
import { BENCH_SEAT } from "./BENCH_SEAT";

/** A padded top on four legs. */
export function declareBench(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBench.Dimension,
    { kind: AutoMovieArchetypeBench.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBench.Affordance,
  AutoMovieArchetypeBench.Dimension
> {
  const { length, width, height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBench.Dimension, number>
  >;
  const corners = [
    { name: "left-front", x: 1, z: 1 },
    { name: "left-back", x: 1, z: -1 },
    { name: "right-front", x: -1, z: 1 },
    { name: "right-back", x: -1, z: -1 },
  ] as const;
  return {
    id,
    name: "weight bench",
    dimensions,
    parts: [
      {
        id: "pad",
        color: "#2c2f33",
        shape: { type: "box", width, height: BENCH_PAD, depth: length },
      },
      ...corners.map(({ name, x, z }): IAutoMovieModelElement => {
        const offset = {
          x: x * (width / 2 - BENCH_LEG),
          z: z * (length / 2 - BENCH_INSET),
        };
        return {
          id: `leg-${name}`,
          color: "#b8bcc2",
          shape: {
            type: "strut",
            radius: BENCH_LEG,
            from: { part: null, offset },
            to: { part: "pad", align: { y: "min" }, offset },
          },
        };
      }),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "pad", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "surface",
        kind: "surface",
        at: { part: "pad", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "seat",
        kind: "seat",
        at: {
          part: "pad",
          align: { y: "max", z: "max" },
          offset: { z: -BENCH_SEAT / 2 },
        },
        depth: BENCH_SEAT,
        width,
      },
      {
        id: "edge",
        kind: "surface",
        at: { part: "pad", align: { x: "max", y: "max" } },
        depth: length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
