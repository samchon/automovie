import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeFork } from "../../models/props/household/AutoMovieArchetypeFork";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/** A steel fork with its butt at Y zero and its tines toward `+Y`. */
export function createForkArchetype(
  params: AutoMovieArchetypeFork.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFork.Affordance,
  HandToolDrawDimension
> {
  const length = { dimension: "length" } as const;
  const blade = { dimension: "blade" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  const mass = { dimension: "mass" } as const;
  const handle = declareToolHandle(
    { operator: "-", left: length, right: blade },
    { steel: true, precision: true },
  );
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "fork",
    draw: drawHandTool("fork", params, seed),
    parts: [
      handle.part,
      {
        id: "tines",
        shape: {
          type: "box",
          width: bladeWidth,
          height: blade,
          depth: 0.002,
        },
        color: "#b9bcc0",
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "tines", align: { y: "min" } },
      },
    ],
    sites: [
      handle.site,
      {
        id: "face",
        kind: "surface",
        direction: "along",
        at: { part: "tines", align: { y: "max" } },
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
