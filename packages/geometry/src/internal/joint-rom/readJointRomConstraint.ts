import { AutoMovieGeometryHumanoidRomOperations } from "../../operations/AutoMovieGeometryHumanoidRomOperations";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

const DEFAULT_HUMANOID_ROM = AutoMovieGeometryHumanoidRomOperations.DEFAULT_HUMANOID_ROM;

/** Resolve an override or the default clinical limit of a bone. */
export function readJointRomConstraint(
  bone: AutoMovieHumanoidBone,
  override: IAutoMovieJointConstraint | null,
): IAutoMovieJointConstraint | null {
  return override ?? DEFAULT_HUMANOID_ROM[bone] ?? null;
}
