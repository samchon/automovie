import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelEllipticArc,
} from "@automovie/interface";

import type { AutoMovieArchetypeSignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import type { IStreetFixtureChoices } from "./IStreetFixtureChoices";

/**
 * A square post up to the top of a STOP sign on its front. The R1-1 blank is a
 * regular octagon with flats at its top, bottom and sides, `head` across them.
 */
export function declareSignPost(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStreetFixture.Dimension,
    IStreetFixtureChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSignPost.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  const { height, diameter, head, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeSignPost.Dimension, number>
  >;
  const half: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { head: 1 } }] },
    { head },
  );
  // Flats at the top, bottom and sides, `head` across them: a regular octagon
  // whose edge middles lie on the circle, its first corner an eighth of a turn
  // from the side flat.
  const octagon: IAutoMovieModelEllipticArc = {
    center: { x: 0, y: 0 },
    radii: { x: half, y: half },
    from: 22.5,
    to: 382.5,
    segments: 8,
    touch: "face",
  };
  return {
    id,
    name: `sign post ${dimensions.choices.model}`,
    dimensions,
    parts: [
      {
        id: "post",
        color: "#9aa1a8",
        shape: {
          type: "box",
          width: diameter,
          height: AutoMovieCoreModelCompiler.derive(
            {
              terms: [
                { factor: 1, powers: { height: 1 } },
                { factor: 1, powers: { head: 1 } },
              ],
            },
            { height, head },
          ),
          depth: diameter,
        },
      },
      {
        id: "sign",
        color: "#c8102e",
        // The blank's thickness is an estimate.
        shape: { type: "extrusion", outer: [octagon], depth: 0.003 },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "post", align: { y: "min" } } },
      {
        parent: { part: "post", align: { y: "max", z: "max" } },
        child: { part: "sign", align: { y: "max", z: "min" } },
      },
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        at: {
          part: "sign",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        outline: "face",
      },
      {
        id: "post",
        kind: "bar",
        symmetry: "half",
        at: {
          part: "post",
          align: { y: "min" },
          offset: {
            y: AutoMovieCoreModelCompiler.derive(
              { terms: [{ factor: 0.5, powers: { height: 1 } }] },
              { height },
            ),
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: height,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
