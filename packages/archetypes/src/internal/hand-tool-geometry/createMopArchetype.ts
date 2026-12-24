import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMop } from "../../models/props/tool/AutoMovieArchetypeMop";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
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
  params: AutoMovieArchetypeMop.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMop.Affordance,
  LongImplementDrawDimension
> {
  const width = quantity<LongImplementDrawDimension>("width");
  const headHeight = quantity<LongImplementDrawDimension>("headHeight");
  const shaftDiameter = quantity<LongImplementDrawDimension>("shaftDiameter");
  const swivel = quantity<LongImplementDrawDimension>("swivel");
  /** A height over the pad, in thicknesses of the shaft. */
  const above = (times: number) =>
    sum<LongImplementDrawDimension>(headHeight, scaled(times, shaftDiameter));
  const cross = scaled<LongImplementDrawDimension>(0.8, shaftDiameter);
  const foot = scaled<LongImplementDrawDimension>(1.6, shaftDiameter);
  const tool = declareGroundTool(
    { part: "head", align: { y: "min" } },
    above(1.4),
    quantity("length"),
    MATERIAL_DENSITIES.beech,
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
        shape: { type: "box", width, height: headHeight, depth: quantity("headDepth") },
        color: "#d9dde2",
        density: MATERIAL_DENSITIES.polypropylene,
      },
      {
        // Low enough for the shaft to lie down beside it.
        id: "foot",
        shape: {
          type: "box",
          width: foot,
          height: scaled(0.45, shaftDiameter),
          depth: foot,
        },
        color: "#3f6fb0",
        density: MATERIAL_DENSITIES.polypropylene,
      },
      {
        id: "cross",
        shape: { type: "box", width: cross, height: cross, depth: cross },
        color: "#3f6fb0",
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
      { parent: { part: null, offset: { y: above(1) } }, child: { part: "cross" } },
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
    sites: touching([...tool.sites, ...sweptGrips()]),
    physics: { mass: quantity("mass"), material: "composite", acoustic: "wood" },
  };
}
