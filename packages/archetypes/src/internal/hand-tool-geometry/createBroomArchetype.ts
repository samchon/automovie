import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBroom } from "../../models/props/tool/AutoMovieArchetypeBroom";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";
import { sweptGrips } from "./sweptGrips";

/** A tuft's thickness and the least distance between two, shares of the head's depth. */
const TUFT: number = 0.18;
const PITCH: number = 0.24;

/** The rows of tufts across the head, each at its share of the head's depth. */
const ROWS = [
  ["tuftA", -1.5 * PITCH],
  ["tuftB", -0.5 * PITCH],
  ["tuftC", 0.5 * PITCH],
  ["tuftD", 1.5 * PITCH],
] as const;

/**
 * A broom standing on its bristles, with a place on its shaft for each hand.
 *
 * The bristles are one stiff body with tufts drawn in it, which does not lean
 * when it is dragged.
 */
export function createBroomArchetype(
  params: AutoMovieArchetypeBroom.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBroom.Affordance,
  LongImplementDrawDimension
> {
  const width = quantity<LongImplementDrawDimension>("width");
  const bristle = quantity<LongImplementDrawDimension>("bristle");
  const headHeight = quantity<LongImplementDrawDimension>("headHeight");
  const headDepth = quantity<LongImplementDrawDimension>("headDepth");
  const tuft = scaled<LongImplementDrawDimension>(TUFT, headDepth);
  const tool = declareGroundTool(
    { part: "bristles", align: { y: "min" } },
    headHeight,
    quantity("length"),
    MATERIAL_DENSITIES.beech,
  );
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "broom",
    draw: {
      ...drawLongImplement("broom", params, seed),
      // Bristles whose length nobody states take most of the head.
      laws: { bristle: scaled(0.65, headHeight) },
    },
    parts: [
      {
        id: "head",
        shape: {
          type: "box",
          width,
          height: difference<LongImplementDrawDimension>(headHeight, bristle),
          depth: headDepth,
        },
        color: "#b98d5b",
        density: MATERIAL_DENSITIES.beech,
      },
      {
        // Weighs and touches for the tufts drawn in it, as dense as they fill it.
        id: "bristles",
        shape: { type: "box", width, height: bristle, depth: headDepth },
        color: "#c9a24a",
        opacity: 0,
        density:
          0.25 *
          Math.PI *
          (TUFT / PITCH) ** 2 *
          MATERIAL_DENSITIES.polypropylene,
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      ...ROWS.map(([id]) => ({
        id,
        shape: {
          type: "cylinder" as const,
          radius: scaled<LongImplementDrawDimension>(0.5, tuft),
          height: bristle,
        },
        color: "#c9a24a",
        drawn: true as const,
      })),
      tool.part,
    ],
    repeats: ROWS.map(([id, across]) => ({
      parts: [id],
      at: {
        part: "bristles",
        align: { y: "min" as const },
        offset: { z: scaled<LongImplementDrawDimension>(across, headDepth) },
      },
      course: {
        type: "line" as const,
        along: "x" as const,
        align: "center" as const,
        length: difference<LongImplementDrawDimension>(width, tuft),
      },
      spacing: { least: scaled<LongImplementDrawDimension>(PITCH, headDepth) },
    })),
    connections: [
      { parent: { part: null }, child: { part: "bristles", align: { y: "min" } } },
      {
        parent: { part: "bristles", align: { y: "max" } },
        child: { part: "head", align: { y: "min" } },
      },
      ...ROWS.map(([id]) => ({
        parent: { part: null },
        child: { part: id, align: { y: "min" as const } },
      })),
    ],
    sites: touching([...tool.sites, ...sweptGrips()]),
    physics: { mass: quantity("mass"), material: "composite", acoustic: "wood" },
  };
}
