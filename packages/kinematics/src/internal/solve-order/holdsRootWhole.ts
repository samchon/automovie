import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { holdOf } from "./holdOf";

/**
 * Whether a relation fixes a body's root link in all six directions with no movable joint
 * between the held link and the root.
 */
export function holdsRootWhole(
  staging: IAutoMovieResolvedStaging,
  resolved: IAutoMovieResolvedStatement,
  body: number,
): boolean {
  const held = holdOf(resolved, body);
  if (held === null) return false;
  const { links } = staging.bodies[body]!.rig;
  for (let at: number = held.link; at > 0; at = links[at]!.parent)
    if (links[at]!.count > 0) return false;
  return true;
}
