import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMop } from "../../models/props/tool/AutoMovieArchetypeMop";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { MOP_COLORS } from "./MOP_COLORS";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";
import { sweptGrips } from "./sweptGrips";

/**
 * A flat mop standing on its pad, with a place on its shaft for each hand.
 *
 * The pad turns on a cross under the shaft, about `X` and about `Z`, so it
 * stays flat on the floor while the shaft leans.
 */
export function createMopArchetype(
  { colors: chosen, ...params }: AutoMovieArchetypeMop.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMop.Affordance,
  LongImplementDrawDimension
> {
  const colors = { ...MOP_COLORS, ...chosen };
  const width = quantity<LongImplementDrawDimension>("width");
  const headHeight = quantity<LongImplementDrawDimension>("headHeight");
  const swivel = quantity<LongImplementDrawDimension>("swivel");
  const cross = quantity<LongImplementDrawDimension>("crossSize");
  const foot = quantity<LongImplementDrawDimension>("footWidth");
  const middle = sum<LongImplementDrawDimension>(
    headHeight,
    quantity("crossHeight"),
  );
  const tool = declareGroundTool(
    { part: "head", align: { y: "min" } },
    sum(middle, scaled(0.5, cross)),
    quantity("length"),
    MATERIAL_DENSITIES.beech,
    colors.shaft,
  );
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "mop",
    draw: drawLongImplement("mop", params, seed),
    parts: [
      {
        id: "head",
        shape: {
          type: "box",
          width,
          height: headHeight,
          depth: quantity("headDepth"),
        },
        color: colors.pad,
        density: MATERIAL_DENSITIES.polypropylene,
      },
      {
        id: "foot",
        shape: {
          type: "box",
          width: foot,
          height: quantity("footHeight"),
          depth: foot,
        },
        color: colors.joint,
        density: MATERIAL_DENSITIES.polypropylene,
      },
      {
        id: "cross",
        shape: { type: "box", width: cross, height: cross, depth: cross },
        color: colors.joint,
        density: MATERIAL_DENSITIES.polypropylene,
      },
      tool.part,
    ],
    connections: [
      { parent: { part: null }, child: { part: "head", align: { y: "min" } } },
      {
        parent: { part: "head", align: { y: "max" } },
        child: { part: "foot", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: middle } },
        child: { part: "cross" },
      },
    ],
    joints: [
      {
        id: "tilt",
        kind: "hinge",
        at: {
          part: "cross",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: swivel,
        reverse: swivel,
        carries: ["cross"],
        rides: null,
      },
      {
        id: "roll",
        kind: "hinge",
        at: {
          part: "cross",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: swivel,
        reverse: swivel,
        carries: ["head", "foot"],
      },
    ],
    sites: touching([tool.face, { id: "grip", ...tool.hold }, ...sweptGrips()]),
    physics: { mass: quantity("mass"), material: "composite", acoustic: "wood" },
  };
}
