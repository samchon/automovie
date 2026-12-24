import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBroom } from "../../models/props/tool/AutoMovieArchetypeBroom";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { BROOM_COLORS } from "./BROOM_COLORS";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";
import { sweptGrips } from "./sweptGrips";

/** The rows of tufts across the head, each at its place in distances of two rows. */
const ROWS = [
  ["tuftA", -1.5],
  ["tuftB", -0.5],
  ["tuftC", 0.5],
  ["tuftD", 1.5],
] as const;

/**
 * A broom standing on its bristles, with a place on its shaft for each hand.
 *
 * The bristles are one stiff body with tufts drawn in it. With a stated `lean` it
 * turns about its roots, and the tufts go along.
 */
export function createBroomArchetype(
  { colors: chosen, ...params }: AutoMovieArchetypeBroom.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBroom.Affordance,
  LongImplementDrawDimension
> {
  const colors = { ...BROOM_COLORS, ...chosen };
  const width = quantity<LongImplementDrawDimension>("width");
  const bristle = quantity<LongImplementDrawDimension>("bristle");
  const headHeight = quantity<LongImplementDrawDimension>("headHeight");
  const headDepth = quantity<LongImplementDrawDimension>("headDepth");
  const tuft = quantity<LongImplementDrawDimension>("tuft");
  const pitch = quantity<LongImplementDrawDimension>("tuftPitch");
  const spread: IAutoMovieModelDeclaration.IArithmetic<LongImplementDrawDimension> =
    { operator: "/", left: tuft, right: pitch };
  const tool = declareGroundTool(
    { part: "bristles", align: { y: "min" } },
    headHeight,
    quantity("length"),
    MATERIAL_DENSITIES.beech,
    colors.shaft,
  );
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "broom",
    draw: drawLongImplement("broom", params, seed),
    parts: [
      {
        id: "head",
        shape: {
          type: "box",
          width,
          height: difference<LongImplementDrawDimension>(headHeight, bristle),
          depth: headDepth,
        },
        color: colors.head,
        density: MATERIAL_DENSITIES.beech,
      },
      {
        // Weighs and touches for the tufts drawn in it, as dense as they fill it.
        id: "bristles",
        shape: { type: "box", width, height: bristle, depth: headDepth },
        color: colors.bristles,
        opacity: 0,
        density: scaled(
          0.25 * Math.PI * MATERIAL_DENSITIES.polypropylene,
          { operator: "*", left: spread, right: spread },
        ),
        ...(params.squeeze === undefined ? {} : { yields: params.squeeze }),
      },
      ...ROWS.map(([id]) => ({
        id,
        shape: {
          type: "cylinder" as const,
          radius: scaled<LongImplementDrawDimension>(0.5, tuft),
          height: bristle,
        },
        color: colors.bristles,
        drawn: true as const,
      })),
      tool.part,
    ],
    repeats: ROWS.map(([id, across]) => ({
      parts: [id],
      at: {
        part: "bristles",
        align: { y: "min" as const },
        offset: { z: scaled<LongImplementDrawDimension>(across, pitch) },
      },
      course: {
        type: "line" as const,
        along: "x" as const,
        align: "center" as const,
        length: difference<LongImplementDrawDimension>(width, tuft),
      },
      spacing: { least: pitch },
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
    ...(params.lean === undefined
      ? {}
      : {
          joints: [
            {
              id: "lean",
              kind: "hinge" as const,
              at: {
                part: "bristles",
                align: { y: "max" as const },
                facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
              },
              travel: params.lean,
              reverse: params.lean,
              carries: ["bristles", ...ROWS.map(([id]) => id)],
            },
          ],
        }),
    sites: touching([tool.face, { id: "grip", ...tool.hold }, ...sweptGrips()]),
    physics: { mass: quantity("mass"), material: "composite", acoustic: "wood" },
  };
}
