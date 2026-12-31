import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { frameParts } from "../motion-measuring/frameParts";

/**
 * The seconds in which some relation joins a frame of a body.
 *
 * A frame on a site is joined by a relation at that site, and one on a link by a relation
 * at any place of that link.
 */
export function takenTimes(
  { relations }: IAutoMovieStagedMotion,
  frame: IAutoMovieResolvedFrame,
): readonly IAutoMovieMotionInterval[] {
  if (relations.length === 0) return [];
  const asked = frameParts(frame);
  const wantedSites: Set<string> = new Set();
  const wantedLinks: Set<string> = new Set();
  for (let i: number = 0; i < asked.length; ++i) {
    const wanted = asked[i]!;
    if (wanted.type === "derived") continue;
    if (wanted.site >= 0) wantedSites.add(`${wanted.body}:${wanted.site}`);
    else if (wanted.type === "fixed")
      wantedLinks.add(`${wanted.body}:${wanted.link}`);
  }
  if (wantedSites.size === 0 && wantedLinks.size === 0) return [];
  const out: IAutoMovieMotionInterval[] = [];
  for (let i: number = 0; i < relations.length; ++i) {
    const { a, b, interval } = relations[i]!;
    let matches: boolean = false;
    for (const side of [a, b]) {
      for (const part of frameParts(side)) {
        if (part.type === "derived") continue;
        if (
          (part.site >= 0 && wantedSites.has(`${part.body}:${part.site}`)) ||
          (part.type === "fixed" && wantedLinks.has(`${part.body}:${part.link}`))
        ) {
          matches = true;
          break;
        }
      }
      if (matches) break;
    }
    if (matches) out.push(interval);
  }
  return out;
}
