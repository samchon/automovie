import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IRootSection } from "./IRootSection";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { holderLink } from "./holderLink";

/**
 * Bodies whose whole movement a section reads: what bears its body, and those in whose frame its way
 * is stated. A root that rests or that a relation holds reads none.
 */
export function sourcesOfSection(
  staging: IAutoMovieResolvedStaging,
  { body, holder, by }: Pick<IRootSection, "body" | "holder" | "by">,
): readonly number[] {
  if (typeof by !== "object" && by !== "base") return [];
  const bearer: number = holder === -1
    ? -1
    : (holderLink(staging, body, holder)?.body ?? -1);
  return [
    ...(bearer === -1 ? [] : [bearer]),
    ...(typeof by === "object" ? bodiesOfFrame(by.way.in) : []),
  ];
}
