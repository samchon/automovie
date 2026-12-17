import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeHandSaw } from "../../props/tool/AutoMovieArchetypeHandSaw";
import { HAND_TOOL_DRAW_BLADE_DEPTH } from "./HAND_TOOL_DRAW_BLADE_DEPTH";
import { HAND_TOOL_DRAW_GRIP } from "./HAND_TOOL_DRAW_GRIP";
import type { IHandToolDrawParams } from "./IHandToolDrawParams";
import { drawHandTool } from "./drawHandTool";

/**
 * A hand saw, its blade along `+Y` with the teeth toward `+Z`.
 *
 * The grip runs across the heel, square to the line from the grip to the middle
 * of the tooth line (the hang), so the fist thrusts along that line. Two cheeks
 * join it to the blade's root.
 */
export function createHandSawArchetype(
  params: Pick<
    IHandToolDrawParams,
    "id" | "length" | "gripDiameter" | "mass" | "blade"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHandSaw.Affordance,
  AutoMovieArchetypeHandSaw.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandTool("saw", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, blade, gripDiameter, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeHandSaw.Dimension, number>>;
  const wood: string = "#8a5a35";
  const radius: number = gripDiameter / 2;
  const cheek: number = radius / 2;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "saw",
    dimensions: dimensions.value,
    parts: [
      {
        id: "handle",
        shape: { type: "cylinder", radius, height: HAND_TOOL_DRAW_GRIP },
        color: wood,
      },
      {
        id: "blade",
        shape: {
          type: "box",
          width: 0.001,
          height: blade,
          depth: HAND_TOOL_DRAW_BLADE_DEPTH,
        },
        color: "#b9bcc0",
        density: 11,
      },
      ...([
        { id: "heelFront", side: 1 },
        { id: "heelBack", side: -1 },
      ] as const).map(({ id, side }) => ({
        id,
        shape: {
          type: "strut" as const,
          radius: cheek,
          from: {
            part: "handle",
            offset: { y: side * (HAND_TOOL_DRAW_GRIP / 2 - radius) },
          },
          to: {
            part: "blade",
            align: { y: "min" as const },
            offset: { y: cheek, z: (side * HAND_TOOL_DRAW_BLADE_DEPTH) / 3 },
          },
        },
        color: wood,
      })),
    ],
    connections: [
      {
        parent: { part: null, offset: { y: length } },
        child: { part: "blade", align: { y: "max" } },
      },
      {
        parent: {
          part: null,
          offset: { y: (length - blade) / 2 },
          facing: {
            out: { x: 0, y: -HAND_TOOL_DRAW_BLADE_DEPTH / 2, z: length / 2 },
          },
        },
        child: { part: "handle" },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        grip: "power",
        aperture: gripDiameter,
        length: HAND_TOOL_DRAW_GRIP,
      },
      {
        id: "face",
        kind: "ledge",
        direction: "normal",
        at: {
          part: "blade",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
        length: blade,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}
