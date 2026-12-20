import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../seeded-parameters/requireArchetypeFixture";
import { environmentCompiler } from "./environmentCompiler";

/** Require the exact path, including any literal slashes in a segment. */
export function environmentAnchor(
  environment: IAutoMovieCompiledEnvironment,
  ...path: IAutoMovieEnvironmentAnchor["path"]
): IAutoMovieRigidTransform {
  return requireArchetypeFixture(
    environmentCompiler.environment.anchor({ environment, path }),
  ).frame;
}
