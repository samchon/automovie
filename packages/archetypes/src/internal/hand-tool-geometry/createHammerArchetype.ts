import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeHammer } from "../../models/props/tool/AutoMovieArchetypeHammer";
import { HAMMER_HEAD } from "./HAMMER_HEAD";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/** A hammer, its shaft along `+Y` and a steel head across the shaft's top. */
export function createHammerArchetype(
  params: AutoMovieArchetypeHammer.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHammer.Affordance,
  HandToolDrawDimension
> {
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const headMass = { dimension: "headMass" } as const;
  const handle = declareToolHandle(
    { operator: "-", left: length, right: HAMMER_HEAD },
    { atButt: true },
  );
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "hammer",
    draw: drawHandTool("hammer", params, seed),
    parts: [
      handle.part,
      {
        id: "head",
        shape: { type: "box", width: 0.028, height: HAMMER_HEAD, depth: 0.11 },
        color: "#55595f",
        mass: headMass,
      },
    ],
    connections: [
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "head", align: { y: "min" } },
      },
    ],
    sites: [
      handle.site,
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "head",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
