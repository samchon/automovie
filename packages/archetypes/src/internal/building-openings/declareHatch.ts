import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { HALF } from "../model-laws/HALF";
import { HATCH_DATA_HATCH } from "./HATCH_DATA_HATCH";

/**
 * A curb of four walls round the roof opening and a cover that rests on their
 * tops, hinged along the outer edge of the `-Z` wall.
 */
export function declareHatch(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeHatch.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHatch.Affordance,
  AutoMovieArchetypeHatch.Dimension
> {
  const { width, length, curb, wall, cover, swing } = HATCH_DATA_HATCH;
  /** A side of the opening with a wall at each end. */
  const walled = (side: number): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { side: 1 } },
          { factor: 2, powers: { wall: 1 } },
        ],
      },
      { side, wall },
    );
  const outer: number = walled(length);
  const halfWidth: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: width,
  });
  const halfLength: number = AutoMovieCoreModelCompiler.derive(HALF, {
    a: length,
  });
  const plate = (
    name: string,
    x: number,
    y: number,
    z: number,
  ): IAutoMovieModelElement => ({
    id: name,
    color: "#8c3b22",
    shape: { type: "box", width: x, height: y, depth: z },
  });
  return {
    id,
    name: "roof hatch",
    dimensions,
    parts: [
      plate("curb-ladder", outer, curb, wall),
      plate("curb-hinge", outer, curb, wall),
      plate("curb-left", wall, curb, width),
      plate("curb-right", wall, curb, width),
      plate("cover", outer, cover, walled(width)),
    ],
    connections: [
      {
        parent: { part: null, offset: { z: halfWidth } },
        child: { part: "curb-ladder", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null, offset: { z: -halfWidth } },
        child: { part: "curb-hinge", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: null, offset: { x: halfLength } },
        child: { part: "curb-left", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: null, offset: { x: -halfLength } },
        child: { part: "curb-right", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "curb-hinge", align: { y: "max", z: "min" } },
        child: { part: "cover", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: {
          part: "cover",
          align: { y: "min", z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: swing,
        carries: ["cover"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "push",
        kind: "surface",
        at: {
          part: "cover",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: length,
        depth: width,
      },
      {
        id: "opening",
        kind: "aperture",
        at: {
          part: "curb-ladder",
          align: { y: "max", z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: length,
        height: width,
      },
    ],
    physics: { mass: dimensions.values.mass!, material: "steel" },
  };
}
