import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeTool } from "../../models/props/tool/AutoMovieArchetypeTool";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { HAND_TOOL_DRAW_BANDS } from "./HAND_TOOL_DRAW_BANDS";
import { createForkArchetype } from "./createForkArchetype";
import { createHammerArchetype } from "./createHammerArchetype";
import { createHandSawArchetype } from "./createHandSawArchetype";
import { createLadleArchetype } from "./createLadleArchetype";
import { createScrewdriverArchetype } from "./createScrewdriverArchetype";
import { createSpoonArchetype } from "./createSpoonArchetype";
import { createStagePrimingWireArchetype } from "./createStagePrimingWireArchetype";
import { createTableKnifeArchetype } from "./createTableKnifeArchetype";

/** Draw and compile the tool of the kind the params name. */
export function createToolArchetype(
  params: AutoMovieArchetypeTool.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTool.Affordance,
  AutoMovieArchetypeTool.Dimension
> {
  // The input spans every kind; the kind's producer checks what its own kind takes.
  if (!Object.hasOwn(HAND_TOOL_DRAW_BANDS, params.kind))
    return refuseArchetypeVariant("tool", "kind", params.kind, HAND_TOOL_DRAW_BANDS);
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
