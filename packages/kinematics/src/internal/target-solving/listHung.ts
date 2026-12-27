import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "../root-carrying/rootSections";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import type { IHung } from "./IHung";
import { bearingLink } from "./bearingLink";

/**
 * List the bodies that have hung on a moving link until a second, each with the pose in which it hung there last.
 *
 * Such a hold leaves a direction open, so nothing gives the body its place at a second without a solve. What a bearer
 * only takes at this second stays where it is, because the bearer comes to it.
 *
 * @param near The movement at the second, for a hold of which no second is solved yet.
 * @param solved The seconds that are solved, of which the last one in the same hold counts.
 */
export function listHung(
  timed: ITimed,
  second: number,
  near: IAutoMovieResolvedPose,
  solved: readonly Pick<ISolvedKnot, "second" | "pose">[],
): readonly IHung[] {
  const { staging } = timed;
  return rootSections(timed, true).flatMap((section): readonly IHung[] => {
    const { body, interval: { start, end } } = section;
    if (start >= second || second > end) return [];
    const on: IHung["on"] | null = bearingLink(staging, section);
    if (on === null) return [];
    const last: Pick<ISolvedKnot, "second" | "pose"> | null = solved.reduce<Pick<ISolvedKnot, "second" | "pose"> | null>(
      (found, one) => (start <= one.second && one.second < second && (found === null || found.second < one.second) &&
        [body, on.body].every((number) => one.pose.bodies.some((other) => other.body === number))
        ? one
        : found),
      null,
    );
    return [{ body, on, from: last?.pose ?? near }];
  });
}
