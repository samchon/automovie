import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLongTool } from "../../models/props/tool/AutoMovieArchetypeLongTool";
import { createBroomArchetype } from "./createBroomArchetype";
import { createFishingRodArchetype } from "./createFishingRodArchetype";
import { createForestAxeArchetype } from "./createForestAxeArchetype";
import { createMopArchetype } from "./createMopArchetype";
import { createShovelArchetype } from "./createShovelArchetype";
import { createStageAtlatlArchetype } from "./createStageAtlatlArchetype";
import { createStageSlingArchetype } from "./createStageSlingArchetype";
import { createStageSpongeRammerArchetype } from "./createStageSpongeRammerArchetype";
import { createStageTrailHandspikeArchetype } from "./createStageTrailHandspikeArchetype";
import { createStageWormArchetype } from "./createStageWormArchetype";

/** Declare the long implement of the kind the params name. */
export function createLongToolArchetype(
  params: AutoMovieArchetypeLongTool.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLongTool.Affordance,
  AutoMovieArchetypeLongTool.Dimension
> {
  switch (params.kind) {
    case "broom":
      return createBroomArchetype(params, seed);
    case "mop":
      return createMopArchetype(params, seed);
    case "shovel":
      return createShovelArchetype(params, seed);
    case "forestAxe":
      return createForestAxeArchetype(params, seed);
    case "fishingRod":
      return createFishingRodArchetype(params, seed);
    case "spongeRammer":
      return createStageSpongeRammerArchetype(params, seed);
    case "worm":
      return createStageWormArchetype(params, seed);
    case "trailHandspike":
      return createStageTrailHandspikeArchetype(params, seed);
    case "sling":
      return createStageSlingArchetype(params, seed);
    case "atlatl":
      return createStageAtlatlArchetype(params, seed);
  }
}
