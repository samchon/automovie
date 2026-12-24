import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import { AutoMovieGeometryHumanoidRomOperations } from "../../operations/AutoMovieGeometryHumanoidRomOperations";

const DEFAULT_HUMANOID_ROM = AutoMovieGeometryHumanoidRomOperations.DEFAULT_HUMANOID_ROM;

/**
 * Resolve an override or else the limit of the bone of that name in a person.
 *
 * Only for a caller that knows its body as a person. A general reader takes the
 * range that the bone states, and none otherwise.
 */
export function readJointRomConstraint(
  bone: AutoMovieHumanoidBone,
  override: IAutoMovieJointConstraint | null,
): IAutoMovieJointConstraint | null {
  return override ?? DEFAULT_HUMANOID_ROM[bone] ?? null;
}
