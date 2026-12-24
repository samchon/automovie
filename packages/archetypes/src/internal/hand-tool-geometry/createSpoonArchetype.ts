import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSpoon } from "../../models/props/household/AutoMovieArchetypeSpoon";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { declareCutleryBowl } from "./declareCutleryBowl";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/** A steel spoon, a hollow bowl on its handle's end whose far rim ends the length. */
export function createSpoonArchetype(
  params: AutoMovieArchetypeSpoon.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpoon.Affordance,
  HandToolDrawDimension
> {
  const handle = declareToolHandle(
    difference(quantity("length"), quantity("bowl")),
    { steel: true, precision: true },
  );
  const bowl = declareCutleryBowl();
  return {
    type: "model",
    id: params.id ?? "tool",
    location: params.location,
    name: "spoon",
    draw: drawHandTool("spoon", params, seed),
    parts: [handle.part, bowl.part],
    connections: [bowl.connection],
    sites: touching([handle.site, bowl.site]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
      rests: "steel",
    },
  };
}
