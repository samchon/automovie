import type { IAutoMovieArchetypeError } from "@automovie/interface";

import { createModelError } from "../model-compiler/createModelError";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";

/**
 * Name the entry that a finding is about.
 *
 * @param environment The environment's id.
 * @param entry The entry's id.
 * @param section The part of the entry that the finding's path starts at.
 * @param finding What was found.
 */
export function createEnvironmentError(
  environment: string,
  entry: string,
  section: "content" | "place",
  finding: IEnvironmentFinding,
): IAutoMovieArchetypeError {
  return createModelError({
    ...finding,
    archetype: `${environment}/${entry}`,
    path: `entries.${entry}.${section}.${finding.path ?? finding.axis}`,
  });
}
