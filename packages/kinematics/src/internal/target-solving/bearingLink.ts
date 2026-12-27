import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { holderLink } from "../frame-owners/holderLink";
import type { IRootSection } from "../root-carrying/IRootSection";
import type { IHung } from "./IHung";

/**
 * The link on which a body hangs in a section of its root, or `null` where nothing that moves bears it alone.
 *
 * A hold that leaves a direction open gives no whole place, so the section says that the root rests. A relation that
 * holds it whole places it without a solve and is no such section.
 */
export function bearingLink(
  staging: IAutoMovieResolvedStaging,
  { body, by, holder }: Pick<IRootSection, "body" | "by" | "holder">,
): IHung["on"] | null {
  if (by !== "rest" || holder === -1) return null;
  const on: IHung["on"] | null = holderLink(staging, body, holder);
  return on === null || on.body < 0 || (staging.bodies[on.body]!.fixed && on.link === 0)
    ? null
    : on;
}
