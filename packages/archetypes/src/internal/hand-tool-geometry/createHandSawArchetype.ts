import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeHandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";
import { HAND_TOOL_DRAW_GRIP } from "./HAND_TOOL_DRAW_GRIP";
import { drawHandTool } from "./drawHandTool";

/**
 * A hand saw, its blade along `+Y` with the teeth toward `+Z`.
 *
 * The grip runs across the heel, square to the line from the grip to the middle
 * of the tooth line (the hang), so the fist thrusts along that line. Two cheeks
 * join it to the blade's root.
 */
export function createHandSawArchetype(
  params: AutoMovieArchetypeHandSaw.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandSaw.Affordance,
  HandToolDrawDimension
> {
  const length = { dimension: "length" } as const;
  const blade = { dimension: "blade" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const wood = "#8a5a35";
  const radius = { operator: "*", left: 0.5, right: gripDiameter } as const;
  const cheek = { operator: "*", left: 0.25, right: gripDiameter } as const;
  const inset = { operator: "-", left: HAND_TOOL_DRAW_GRIP / 2, right: radius } as const;
  const heel = { operator: "*", left: 0.5, right: { operator: "-", left: length, right: blade } } as const;
  const reach = { operator: "*", left: 0.5, right: length } as const;
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "saw",
    draw: drawHandTool("saw", params, seed),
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
          depth: bladeWidth,
        },
        color: "#b9bcc0",
        // Authored, against the other parts: steel beside a wooden handle.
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
              y: { operator: "*", left: side, right: inset } as const,
            },
          },
          to: {
            part: "blade",
            align: { y: "min" as const },
            offset: {
              y: cheek,
              z: { operator: "*", left: side / 3, right: bladeWidth } as const,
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
              y: { operator: "*", left: -0.5, right: bladeWidth },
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
  };
}
