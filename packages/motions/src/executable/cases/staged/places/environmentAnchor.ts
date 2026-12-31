import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { requireFixture } from "./requireFixture";
import { environmentCompiler } from "./environmentCompiler";

/** Require the exact path, including any literal slashes in a segment. */
export function environmentAnchor(
  environment: IAutoMovieCompiledEnvironment,
  ...path: IAutoMovieEnvironmentAnchor["path"]
): IAutoMovieRigidTransform {
  return requireFixture(
    environmentCompiler.environment.anchor({ environment, path }),
  ).frame;
}
