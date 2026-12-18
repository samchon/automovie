import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeMagazine } from "../../weapons/AutoMovieArchetypeMagazine";
import { MAGAZINE_ROUNDS } from "./MAGAZINE_ROUNDS";

/**
 * One box upright on its base plate, its feed lips on top. A loaded magazine
 * weighs its measured rounds more.
 */
export function declareMagazine(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeMagazine.Dimension>,
  params: AutoMovieArchetypeMagazine.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMagazine.Affordance,
  AutoMovieArchetypeMagazine.Dimension
> {
  const { length, width, depth, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeMagazine.Dimension, number>
  >;
  const carried: number =
    params.loaded === true
      ? AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 1, powers: { mass: 1 } },
              { factor: MAGAZINE_ROUNDS[params.kind] },
            ],
          },
          { mass },
        )
      : mass;
  return {
    id: params.id,
    name: `${params.kind} magazine`,
    dimensions,
    parts: [
      {
        id: "body",
        color: "#2c2f33",
        shape: { type: "box", width, height: length, depth },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
    ],
    sites: [
      { id: "feed", kind: "socket", at: { part: "body", align: { y: "max" } } },
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "power",
        aperture: width,
        length,
      },
      {
        id: "base",
        kind: "surface",
        at: {
          part: "body",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        width,
        depth,
      },
    ],
    physics: {
      mass: carried,
      material: "composite",
      acoustic: "metal",
    },
  };
}
