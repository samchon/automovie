import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { holderLink } from "../frame-owners/holderLink";
import { liveBodiesOfFrame } from "../frame-owners/liveBodiesOfFrame";
import type { IRootSection } from "./IRootSection";
import { derivedBearer } from "./derivedBearer";

/**
 * Bodies whose whole movement a section reads: what bears its body, and those in whose frame its way
 * is stated. A relation in its own holder's axes needs no movement of that holder, nor do places that lie in the axes
 * of the bearer already. A shared grip written in the world does.
 *
 * When `seconds` is given, `held` sub-frames frozen at or before the section's start are excluded
 * because they read a past or starting snapshot rather than the body's movement over the section.
 */
export function sourcesOfSection(
  staging: IAutoMovieResolvedStaging,
  { body, holder, by, in: axes, interval }: Pick<IRootSection, "body" | "holder" | "by" | "in" | "interval">,
  seconds?: Float64Array,
): readonly number[] {
  if (typeof by === "number" && holder === -1) {
    const frame = derivedBearer(staging, body, by, seconds, interval.start);
    if (frame)
      return seconds === undefined ? bodiesOfFrame(frame) : liveBodiesOfFrame(frame, seconds, interval.start);
    const source: number = holderLink(staging, body, by)?.body ?? -1;
    return source === -1 ? [] : [source];
  }
  if (typeof by !== "object" && (by !== "base" || axes === "bearer")) return [];
  const bearer: number = holder === -1
    ? -1
    : (holderLink(staging, body, holder)?.body ?? -1);
  return [
    ...(bearer === -1 ? [] : [bearer]),
    ...(typeof by === "object"
      ? seconds === undefined
        ? bodiesOfFrame(by.way.in)
        : liveBodiesOfFrame(by.way.in, seconds, interval.start)
      : []),
  ];
}
