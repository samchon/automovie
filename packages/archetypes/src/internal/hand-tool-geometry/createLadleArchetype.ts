import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeLadle } from "../../models/props/household/AutoMovieArchetypeLadle";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/** A steel ladle, its handle from Y zero and its rounded bowl beyond. */
export function createLadleArchetype(
  params: AutoMovieArchetypeLadle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLadle.Affordance,
  HandToolDrawDimension
> {
  const length = { dimension: "length" } as const;
  const bowl = { dimension: "bowl" } as const;
  const mass = { dimension: "mass" } as const;
  const handle = declareToolHandle(
    { operator: "-", left: length, right: bowl },
    { steel: true, precision: true },
  );
  const round = { operator: "*", left: 0.5, right: bowl } as const;
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "ladle",
    draw: drawHandTool("ladle", params, seed),
    parts: [
      handle.part,
      {
        id: "bowl",
        shape: { type: "sphere", radius: round },
        color: "#b9bcc0",
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "bowl", align: { y: "min" } },
      },
    ],
    sites: [
      handle.site,
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "bowl",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}
