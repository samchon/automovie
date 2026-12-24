import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSpoon } from "../../models/props/household/AutoMovieArchetypeSpoon";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import { SPOON_COLORS } from "./SPOON_COLORS";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import { declareCutleryBowl } from "./declareCutleryBowl";
import { declareToolHandle } from "./declareToolHandle";
import { drawHandTool } from "./drawHandTool";

/** A steel spoon, a hollow bowl on its handle's end whose far rim ends the length. */
export function createSpoonArchetype(
  { colors: chosen, ...params }: AutoMovieArchetypeSpoon.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpoon.Affordance,
  HandToolDrawDimension
> {
  const colors = { ...SPOON_COLORS, ...chosen };
  const handle = declareToolHandle(
    difference(quantity("length"), quantity("bowl")),
    colors.handle,
    { steel: true },
  );
  const bowl = declareCutleryBowl(colors.bowl);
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
