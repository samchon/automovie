import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSignPost } from "../../architecture/structure/AutoMovieArchetypeSignPost";
import type { AutoMovieArchetypeStreetFixture } from "../../architecture/structure/AutoMovieArchetypeStreetFixture";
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
  const half: number = head / 2;
  const cut: number = half * (Math.SQRT2 - 1);
  const octagon: readonly IAutoMovieProfilePoint[] = [
    { x: half, y: cut },
    { x: cut, y: half },
    { x: -cut, y: half },
    { x: -half, y: cut },
    { x: -half, y: -cut },
    { x: -cut, y: -half },
    { x: cut, y: -half },
    { x: half, y: -cut },
  ];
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
          height: height + head,
          depth: diameter,
        },
      },
      {
        id: "sign",
        color: "#c8102e",
        // The blank's thickness is an estimate.
        shape: { type: "extrusion", outer: octagon, depth: 0.003 },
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
        width: head,
        depth: head,
        outline: octagon.map(({ x, y }) => ({ x, y: 0, z: y })),
      },
      {
        id: "post",
        kind: "bar",
        symmetry: "half",
        at: {
          part: "post",
          align: { y: "min" },
          offset: { y: height / 2 },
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
