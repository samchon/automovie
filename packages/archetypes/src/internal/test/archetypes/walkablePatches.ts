import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentWalkable,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../seeded-parameters/requireArchetypeFixture";
import { environmentCompiler } from "./environmentCompiler";

/** Inspect the declared walkable surfaces before adding a body's clearance. */
export function walkablePatches(
  environment: IAutoMovieCompiledEnvironment,
): readonly IAutoMovieEnvironmentWalkable.IPatch[] {
  return environment.spaces.flatMap(({ id }) =>
    requireArchetypeFixture(environmentCompiler.environment.walkable({
      environment,
      spaceId: id,
      agent: { radius: 0, height: 0 },
    })).regions.flatMap((region) => region.patches),
  );
}
