import type { IAutoMovieScheduleCue, IAutoMovieInteractionEvent } from "@automovie/interface";

import { PREFIX as HUMAN_HIT_TRACK_PREFIX } from "./PREFIX";
import { provisional as humanHitTrackProvisional } from "./provisional";
import { hits as humanPerformanceHitsHits } from "../human-performance-hits/hits";
import { EVENT as HUMAN_HIT_TRACK_EVENT } from "./EVENT";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/*
 * A struck subject's hits as a track of named instants, so an action is synced
 * to a hit as to any instant (`sync({ hit })`).
 *
 * The track of `on` is named `hit:<on>`, or `hit:<on>:<by>` for the hits by one
 * striking prop or anchored striker; each hit is an instant named `hit`, in
 * time order. The schedule asks for it when an action is placed
 * (`resolveSchedule.ILaws.instants`), so the strikers must be composed
 * before the struck performer, as a pursuit is. While the schedule is being
 * placed the melee stops are not resolved yet, so each placed weapon of another
 * person is swept against the struck person alone, as their placed poses show
 * them (`resolveContactEvents`); the flights and the blasts are the
 * hit record's own. Once everything is placed the record's resolved hits are
 * read instead.
 */

/**
 * A hit track's instants, or undefined for a name that is no hit track.
 * Parameter self: The performance being placed.
 * Parameter of: The track's name.
 * Returns: The instants.
 */
export function instants(
  self: IHumanPerformanceState,
  of: string,
): readonly IAutoMovieScheduleCue[] | undefined {
  if (!of.startsWith(HUMAN_HIT_TRACK_PREFIX)) return undefined;
  const [on, by] = of.slice(HUMAN_HIT_TRACK_PREFIX.length).split(":") as [
    string,
    string | undefined,
  ];
  const hits: readonly IAutoMovieInteractionEvent[] = self.resolving
    ? [...humanHitTrackProvisional(self, on), ...humanPerformanceHitsHits(self, on)]
    : humanPerformanceHitsHits(self, on);
  return hits
    .filter(
      (h: IAutoMovieInteractionEvent): boolean =>
        h.target === on &&
        (by === undefined || h.actor === by || h.object === by),
    )
    .map(
      (h: IAutoMovieInteractionEvent): IAutoMovieScheduleCue => ({
        name: HUMAN_HIT_TRACK_EVENT,
        time: h.time,
      }),
    )
    .sort(
      (a: IAutoMovieScheduleCue, b: IAutoMovieScheduleCue) =>
        a.time - b.time,
    );
}
