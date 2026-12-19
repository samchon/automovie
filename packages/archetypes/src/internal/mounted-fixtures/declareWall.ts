import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import { WALL_MASONRY_MODULE } from "./WALL_MASONRY_MODULE";

/**
 * A slab of wall on the floor. One with a breach is laid in half-bond masonry,
 * and each block whose centre lies in the breach breaks off by itself.
 */
export function declareWall(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeWall.Dimension,
    { kind: AutoMovieArchetypeWall.Kind }
  >,
  params: Pick<
    AutoMovieArchetypeWall.IParams,
    "id" | "breach" | "fractureEnergy"
  >,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWall.Affordance,
  AutoMovieArchetypeWall.Dimension
> {
  const { height, length, thickness, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeWall.Dimension, number>
  >;
  const { breach, fractureEnergy } = params;
  const low: boolean = dimensions.choices.kind === "low";
  const size = { width: length, height, depth: thickness } as const;
  const half = (name: "height" | "thickness"): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 0.5, powers: { [name]: 1 } }] },
      { height, thickness },
    );
  const front: number = half("thickness");
  return {
    id: params.id,
    name: low ? "low wall" : "wall",
    dimensions,
    parts: [
      {
        id: "wall",
        color: "#d8d2c4",
        shape:
          breach === undefined
            ? { type: "box", ...size }
            : {
                type: "masonry",
                ...size,
                block: {
                  width: WALL_MASONRY_MODULE.length,
                  height: WALL_MASONRY_MODULE.height,
                },
                loose: {
                  x: breach.centre,
                  bottom: breach.bottom,
                  width: breach.width,
                  height: breach.height,
                },
              },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "wall", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        at: {
          part: null,
          offset: { y: half("height"), z: front },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: length,
        depth: height,
      },
      {
        id: "top",
        kind: "ledge",
        at: { part: null, offset: { y: height, z: front } },
        length,
      },
      ...(low
        ? [
            {
              id: "seat" as const,
              kind: "seat" as const,
              at: { part: null, offset: { y: height, z: front } },
              width: length,
              depth: thickness,
            },
          ]
        : []),
    ],
    ...(breach === undefined
      ? {}
      : { fragments: [{ id: "block", parts: ["wall"], each: "loose" }] }),
    physics: {
      mass,
      material: "concrete",
      ...(fractureEnergy === undefined
        ? {}
        : { outcome: { fracture: fractureEnergy } }),
    },
  };
}
