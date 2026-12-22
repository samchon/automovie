import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeShovel } from "../../models/props/tool/AutoMovieArchetypeShovel";
import { SHOVEL_BUILD } from "./SHOVEL_BUILD";
import { declareGroundTool } from "./declareGroundTool";
import { drawLongImplement } from "./drawLongImplement";

/**
 * A shovel standing on its blade's edge. A yoke on the shaft's end carries the
 * cross bar of the D grip, which is held from above.
 */
export function createShovelArchetype(
  params: AutoMovieArchetypeShovel.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShovel.Affordance,
  LongImplementDrawDimension
> {
  const mass = { dimension: "mass" } as const;
  const shaftDiameter = { dimension: "shaftDiameter" } as const;
  const length = { dimension: "length" } as const;
  const radius = { operator: "*", left: 0.5, right: shaftDiameter } as const;
  const crossbar = { dimension: "crossbar" } as const;
  const bar = { operator: "-", left: length, right: radius } as const;
  const yoke = { operator: "-", left: SHOVEL_BUILD.grip, right: shaftDiameter } as const;
  const tool = declareGroundTool(
    {
      height: SHOVEL_BUILD.blade,
      depth: 0.004,
      color: "#6c7076",
      // Authored, against the other parts: a steel blade beside a wooden shaft.
      density: 8,
    },
    SHOVEL_BUILD.grip,
  );
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "shovel",
    draw: drawLongImplement("shovel", params, seed),
    parts: [
      ...tool.parts,
      {
        id: "grip",
        shape: {
          type: "strut",
          radius,
          from: {
            part: null,
            offset: { x: { operator: "*", left: -0.5, right: crossbar }, y: bar },
          },
          to: {
            part: null,
            offset: { x: { operator: "*", left: 0.5, right: crossbar }, y: bar },
          },
        },
        color: "#b98d5b",
      },
      {
        id: "yoke",
        shape: {
          type: "box",
          width: crossbar,
          height: yoke,
          depth: 0.01,
        },
        color: "#b98d5b",
        // Authored, against the other parts: an open yoke fills a fifth of its box.
        density: 0.2,
      },
    ],
    connections: [
      ...tool.connections,
      {
        parent: { part: "shaft", align: { y: "max" } },
        child: { part: "yoke", align: { y: "min" } },
      },
    ],
    sites: [
      ...tool.sites,
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "grip",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: shaftDiameter,
        length: crossbar,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
