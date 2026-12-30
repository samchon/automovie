import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { HATCH_COLOR } from "./HATCH_COLOR";

/**
 * A curb of four walls round the roof opening and a cover that rests on their
 * tops, hinged along the outer edge of the `-Z` wall.
 */
export function declareHatch(
  params: AutoMovieArchetypeHatch.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeHatch.Dimension>,
  build: AutoMovieArchetypeHatch.IBuild,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHatch.Affordance,
  AutoMovieArchetypeHatch.Dimension
> {
  const { id = "hatch", location } = params;
  const { width, length, curb, wall, cover, swing } = build;
  type Dimension = AutoMovieArchetypeHatch.Dimension;
  type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
  const walls = scaled<Dimension>(2, wall);
  const outer = sum<Dimension>(length, walls);
  const halfWidth = scaled<Dimension>(0.5, width);
  const halfLength = scaled<Dimension>(0.5, length);
  const plate = (
    name: string,
    x: Length,
    y: Length,
    z: Length,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: name,
    color: params.color ?? HATCH_COLOR,
    shape: { type: "box", width: x, height: y, depth: z },
  });
  return {
    type: "model",
    id,
    location,
    name: "roof hatch",
    draw,
    parts: [
      plate("curb-ladder", outer, curb, wall),
      plate("curb-hinge", outer, curb, wall),
      plate("curb-left", wall, curb, width),
      plate("curb-right", wall, curb, width),
      plate("cover", outer, cover, sum<Dimension>(width, walls)),
    ],
    connections: [
      {
        parent: { part: null, offset: { z: halfWidth } },
        child: { part: "curb-ladder", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null, offset: { z: scaled(-1, halfWidth) } },
        child: { part: "curb-hinge", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: null, offset: { x: halfLength } },
        child: { part: "curb-left", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: null, offset: { x: scaled(-1, halfLength) } },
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
    sites: touching([
      {
        id: "push",
        at: {
          part: "cover",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: length,
        depth: width,
      },
      {
        id: "mouth",
        at: {
          part: "curb-ladder",
          align: { y: "max", z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: length,
        height: width,
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
