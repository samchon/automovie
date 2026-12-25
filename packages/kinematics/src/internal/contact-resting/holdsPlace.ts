import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { holderLink } from "../frame-owners/holderLink";
import { holdOf } from "./holdOf";

/**
 * Whether a relation fixes the three translations of a rigid link of a body (with no joint
 * between that link and the body's root), even when one or more rotations remain open.
 */
export function holdsPlace(
  staging: IAutoMovieResolvedStaging,
  body: number,
  relation: number,
): boolean {
  const { statement, frames } = staging.statements[relation]!;
  if (statement.type !== "relation" || statement.meet !== "frames")
    return false;
  const own: IAutoMovieResolvedFrame | undefined = frames
    .slice(0, 2)
    .find((frame) => frame.type === "fixed" && frame.body === body);
  if (own?.type !== "fixed" || holderLink(staging, body, relation) === null)
    return false;
  const { links } = staging.bodies[body]!.rig;
  for (let link: number = own.link; link > 0; link = links[link]!.parent)
    if (links[link]!.count > 0) return false;
  const hold: ReturnType<typeof holdOf> = holdOf(staging, relation);
  return (["x", "y", "z"] as const).every((name) => {
    const direction: (typeof hold)[typeof name] = hold[name];
    return (
      direction === undefined ||
      direction.type === "held" ||
      direction.type === "kept"
    );
  });
}
