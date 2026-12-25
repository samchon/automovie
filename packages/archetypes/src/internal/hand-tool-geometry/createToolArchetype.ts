import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTool } from "../../models/props/tool/AutoMovieArchetypeTool";
import { createForkArchetype } from "./createForkArchetype";
import { createHammerArchetype } from "./createHammerArchetype";
import { createHandSawArchetype } from "./createHandSawArchetype";
import { createLadleArchetype } from "./createLadleArchetype";
import { createScrewdriverArchetype } from "./createScrewdriverArchetype";
import { createSpoonArchetype } from "./createSpoonArchetype";
import { createStagePrimingWireArchetype } from "./createStagePrimingWireArchetype";
import { createTableKnifeArchetype } from "./createTableKnifeArchetype";

/** Declare the tool of the kind the params name. */
export function createToolArchetype(
  params: AutoMovieArchetypeTool.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTool.Affordance,
  AutoMovieArchetypeTool.Dimension
> {
  switch (params.kind) {
    case "hammer":
      return createHammerArchetype(params, seed);
    case "saw":
      return createHandSawArchetype(params, seed);
    case "screwdriver":
      return createScrewdriverArchetype(params, seed);
    case "spoon":
      return createSpoonArchetype(params, seed);
    case "fork":
      return createForkArchetype(params, seed);
    case "ladle":
      return createLadleArchetype(params, seed);
    case "knife":
      return createTableKnifeArchetype(params, seed);
    case "primingWire":
      return createStagePrimingWireArchetype(params, seed);
  }
}
