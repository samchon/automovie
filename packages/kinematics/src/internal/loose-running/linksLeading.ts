import type {
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { bearersOfFrame } from "../frame-owners/bearersOfFrame";

/**
 * List the links of a body that something loose can meet, hang on or pull at, rising. The root is always one.
 *
 * A link without a solid meets nothing. Where the body has no loose part of its own, only a frame of a statement
 * can still join something to that link. A common mass may be shared by all links, so it keeps them all.
 */
export function linksLeading(
  { bodies, statements }: Pick<IAutoMovieResolvedStaging, "bodies" | "statements">,
  body: number,
): readonly number[] {
  const { rig, links }: IAutoMovieResolvedRig = bodies[body]!.rig;
  const all: readonly number[] = [...links.keys()];
  if ((rig.loose ?? []).length > 0) return all;
  const bearers = statements.flatMap(({ frames }) =>
    frames.flatMap((frame) => bearersOfFrame(frame, (own) => Array.from(own))),
  );
  if (bearers.some(({ link }) => link === "any")) return all;
  const solid: ReadonlySet<string> = new Set(
    rig.links.flatMap(({ id, solids }) => (solids.length > 0 ? [id] : [])),
  );
  return all.filter((link) =>
    link === 0 || solid.has(links[link]!.id) || bearers.some((one) => one.body === body && one.link === link));
}
