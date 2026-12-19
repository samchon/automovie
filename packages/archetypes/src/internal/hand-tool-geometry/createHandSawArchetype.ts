import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeHandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";
import { combine } from "../model-laws/combine";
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
  const values = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeHandSaw.Dimension, number>
  >;
  const { length, blade, gripDiameter, mass } = values;
  const wood: string = "#8a5a35";
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { gripDiameter: 1 } }] },
    values,
  );
  // Each cheek is half as thick as the handle, and leaves it its own radius
  // inside the handle's end.
  const cheek: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.25, powers: { gripDiameter: 1 } }] },
    values,
  );
  const inset: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: HAND_TOOL_DRAW_GRIP / 2 },
        { factor: -0.5, powers: { gripDiameter: 1 } },
      ],
    },
    values,
  );
  // The handle sits halfway along the run below the blade, turned toward the
  // middle of the tooth line.
  const heel: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 0.5, powers: { length: 1 } },
        { factor: -0.5, powers: { blade: 1 } },
      ],
    },
    values,
  );
  const reach: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { length: 1 } }] },
    values,
  );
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
            offset: {
              y: AutoMovieCoreModelCompiler.derive(
                { terms: [{ factor: side, powers: { inset: 1 } }] },
                { inset },
              ),
            },
          },
          to: {
            part: "blade",
            align: { y: "min" as const },
            offset: {
              y: cheek,
              z: AutoMovieCoreModelCompiler.derive(
                { terms: [{ factor: 1 / 3, powers: { side: 1, depth: 1 } }] },
                { side, depth: HAND_TOOL_DRAW_BLADE_DEPTH },
              ),
            },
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
          offset: { y: heel },
          facing: {
            out: {
              x: 0,
              y: combine([-0.5, HAND_TOOL_DRAW_BLADE_DEPTH]),
              z: reach,
            },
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
