import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeToilet } from "../../models/architecture/interior/AutoMovieArchetypeToilet";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { SANITARY_CONSTRUCTION_CHINA as CHINA } from "./SANITARY_CONSTRUCTION_CHINA";
import { SANITARY_CONSTRUCTION_ESTIMATES as ESTIMATES } from "./SANITARY_CONSTRUCTION_ESTIMATES";
import { SANITARY_CONSTRUCTION_LIFT as LIFT } from "./SANITARY_CONSTRUCTION_LIFT";
import { drawSanitary } from "./drawSanitary";

/** How far the tank stands off the wall, metres, as the Kohler K-3999 sheet sets it. */
const OFF: number = 0.019;

/** A wall-backed toilet with a forward-facing seat and a lowering lid. */
export function createToiletArchetype(
  params: AutoMovieArchetypeToilet.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeToilet.Affordance,
  AutoMovieArchetypeToilet.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawSanitary("toilet", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareToilet(dimensions.value, params.id));
}

/**
 * The bowl as one block up to the seat ring, the ring, the lid standing open at
 * the seat holes, and the tank. The trip lever is not drawn: the sheet does not
 * place it.
 */
function declareToilet(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSanitary.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeToilet.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  const {
    seat,
    width,
    length,
    seatDepth,
    tankWidth,
    tankDepth,
    tankTop,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeSanitary.Dimension, number>
  >;
  const { ring, lid } = ESTIMATES;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const bowl: number = law(
    [{ factor: 1, powers: { seat: 1 } }, { factor: -ring }],
    { seat },
  );
  return {
    id,
    name: "toilet",
    dimensions,
    parts: [
      {
        id: "bowl",
        shape: {
          type: "box",
          width,
          height: bowl,
          depth: law(
            [{ factor: 1, powers: { length: 1 } }, { factor: -OFF }],
            { length },
          ),
        },
        color: CHINA,
      },
      {
        id: "ring",
        shape: { type: "box", width, height: ring, depth: seatDepth },
        color: CHINA,
      },
      {
        id: "lid",
        shape: { type: "box", width, height: seatDepth, depth: lid },
        color: CHINA,
      },
      {
        id: "tank",
        shape: {
          type: "box",
          width: tankWidth,
          height: law(
            [
              { factor: 1, powers: { tankTop: 1 } },
              { factor: -1, powers: { bowl: 1 } },
            ],
            { tankTop, bowl },
          ),
          depth: tankDepth,
        },
        color: CHINA,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: OFF } },
        child: { part: "bowl", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "bowl", align: { y: "max", z: "max" } },
        child: { part: "ring", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "ring", align: { y: "max", z: "min" } },
        child: { part: "lid", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "bowl", align: { y: "max", z: "min" } },
        child: { part: "tank", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: "ring",
          align: { y: "max", z: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["lid"],
        travel: LIFT,
      },
    ],
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: "ring", align: { y: "max", z: "max" } },
        width,
        depth: seatDepth,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
