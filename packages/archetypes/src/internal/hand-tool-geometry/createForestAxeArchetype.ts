import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeForestAxe } from "../../models/props/tool/AutoMovieArchetypeForestAxe";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sectionBar } from "../device-parts/sectionBar";
import { FOREST_AXE_COLORS } from "./FOREST_AXE_COLORS";
import { HICKORY_HANDLE_DENSITY } from "./HICKORY_HANDLE_DENSITY";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { drawLongImplement } from "./drawLongImplement";

/**
 * A forest axe standing on its head, the edge toward `+Z` and the poll set back
 * from the back of the handle by the measured inset. The head thins from its
 * cheeks to the edge.
 *
 * The head has its read mass. The handle weighs the rest of the axe as a round
 * bar of its wood, which gives its diameter. It curves by the stated `bow`, its
 * middle toward the edge.
 */
export function createForestAxeArchetype(
  { colors: chosen, ...params }: AutoMovieArchetypeForestAxe.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeForestAxe.Affordance,
  LongImplementDrawDimension
> {
  const colors = { ...FOREST_AXE_COLORS, ...chosen };
  const length = quantity<LongImplementDrawDimension>("length");
  const edge = quantity<LongImplementDrawDimension>("edge");
  const headLength = quantity<LongImplementDrawDimension>("headLength");
  const thick = quantity<LongImplementDrawDimension>("headThickness");
  const bow = quantity<LongImplementDrawDimension>("bow");
  const handle = difference<LongImplementDrawDimension>(length, edge);
  const bent = { operator: ">", left: bow, right: 0 } as const;
  const weight = {
    after: ["head"],
    density: params.handleDensity ?? HICKORY_HANDLE_DENSITY,
  } as const;
  return {
    id: params.id ?? "longTool",
    type: "model",
    location: params.location,
    name: "forestAxe",
    draw: drawLongImplement("forestAxe", params, seed),
    parts: [
      {
        // Along local Y from the poll to the edge, local Z down.
        ...sectionBar<LongImplementDrawDimension>(
          "head",
          [
            { y: 0, width: thick, depth: edge },
            { y: quantity("cheekLength"), width: thick, depth: edge },
            { y: headLength, width: quantity("bitThickness"), depth: edge },
          ],
          colors.head,
        ),
        mass: quantity("headMass"),
      },
      {
        id: "shaft",
        enabled: difference<LongImplementDrawDimension>(1, bent),
        shape: {
          type: "strut",
          radius: weight,
          from: { part: null, offset: { y: edge } },
          to: { part: null, offset: { y: length } },
        },
        color: colors.handle,
      },
      {
        id: "shaft",
        enabled: bent,
        shape: {
          type: "extrusion",
          // Its weight sizes this circle, whatever radius stands here.
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: { x: 0.015, y: 0.015 },
              from: 0,
              to: 360,
            },
          ],
          // Short vertical leads keep both endcaps horizontal at the head and butt.
          course: {
            along: {
              points: [
                { x: 0, y: 0, z: 0 },
                { x: 0, y: scaled(0.05, handle), z: 0 },
                { x: 0, y: scaled(0.5, handle), z: bow },
                { x: 0, y: scaled(0.95, handle), z: 0 },
                { x: 0, y: handle, z: 0 },
              ],
            },
          },
          weight,
        },
        color: colors.handle,
      },
    ],
    // The shaft goes through the head's eye, which is not cut out of the head.
    fits: [{ parts: ["shaft", "head"], depth: scaled(0.5, thick) }],
    connections: [
      {
        enabled: bent,
        parent: { part: null, offset: { y: edge } },
        child: { part: "shaft" },
      },
      {
        parent: {
          part: "shaft",
          align: { y: "min", z: "min" },
          offset: { z: scaled(-1, quantity("pollInset")) },
          turn: { x: 90 },
          axes: "model",
        },
        child: { part: "head", align: { y: "min", z: "min" } },
      },
    ],
    sites: touching([
      {
        id: "edge",
        at: {
          part: "head",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          axes: "model",
        },
        width: edge,
      },
      {
        id: "grip",
        symmetry: "round",
        materialPart: "shaft",
        at: {
          part: null,
          offset: { y: sum(edge, scaled(0.5, handle)), z: bow },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: { part: "shaft" },
        length: handle,
      },
    ]),
    physics: { mass: quantity("mass"), material: "composite", acoustic: "wood" },
  };
}
