import type {
  IAutoMovieConstraintValidation,
  IAutoMovieValidateProfileCapabilities,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import { nonBlank } from "./nonBlank";
import { unique } from "./unique";

/**
 * Admit named profiles whose identifiers are unique.
 */
export function validateProfileCapabilities(
  props: IAutoMovieValidateProfileCapabilities.IProps,
): IAutoMovieConstraintValidation {
  const collector: IAutoMovieViolationCollector =
    new AutoMovieGeometryViolationCollector();
  const profileIds: Set<string> = new Set<string>();
  for (const [profileIndex, profile] of props.profiles.entries()) {
    const path: string = `$input.profiles[${profileIndex}]`;
    nonBlank(profile.name, `${path}.name`, "profile name", collector);
    unique(profileIds, profile.id, `${path}.id`, "profile id", collector);
  }
  return collector.toValidation();
}
