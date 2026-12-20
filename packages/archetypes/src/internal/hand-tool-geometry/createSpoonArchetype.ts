import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeSpoon } from "../../models/props/household/AutoMovieArchetypeSpoon";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/** A steel spoon, a disc on its handle's end whose far rim ends the length. */
export function createSpoonArchetype(
  params: AutoMovieArchetypeSpoon.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpoon.Affordance,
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
  const centre = { operator: "-", left: length, right: round } as const;
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "spoon",
    draw: drawHandTool("spoon", params, seed),
    parts: [
      handle.part,
      {
        id: "bowl",
        shape: {
          type: "strut",
          radius: round,
          from: { part: null, offset: { y: centre, z: -0.001 } },
          to: { part: null, offset: { y: centre, z: 0.001 } },
        },
        color: "#b9bcc0",
        surface: "steel",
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
          align: { y: "max" },
          axes: "model",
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
