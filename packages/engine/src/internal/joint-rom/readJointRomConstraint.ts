import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import { DEFAULT_HUMANOID_ROM } from "../humanoid-rom/DEFAULT_HUMANOID_ROM";

/** Resolve an override or the default clinical limit of a bone. */
export function readJointRomConstraint(
  bone: AutoMovieHumanoidBone,
  override: IAutoMovieJointConstraint | null,
): IAutoMovieJointConstraint | null {
  return override ?? DEFAULT_HUMANOID_ROM[bone] ?? null;
}
