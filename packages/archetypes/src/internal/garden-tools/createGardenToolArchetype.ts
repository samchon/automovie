import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { createHandTrowel } from "./createHandTrowel";
import { createNurseryPot } from "./createNurseryPot";
import { createPruningShears } from "./createPruningShears";
import { createSeedling } from "./createSeedling";
import { createSeedlingPlug } from "./createSeedlingPlug";

/** Build one garden-tool kind through its own builder. */
export function createGardenToolArchetype(
  params: AutoMovieArchetypeGardenTool.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGardenTool.Affordance,
  AutoMovieArchetypeGardenTool.Dimension
> {
  switch (params.kind) {
    case "handTrowel":
      return createHandTrowel(params, seed);
    case "pruningShears":
      return createPruningShears(params, seed);
    case "seedling":
      return createSeedling(params, seed);
    case "seedlingPlug":
      return createSeedlingPlug(params, seed);
    case "nurseryPot":
      return createNurseryPot(params, seed);
  }
}
