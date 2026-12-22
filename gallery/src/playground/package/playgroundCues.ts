import type { IAutoMovieIntent, IAutoMovieMotionPerformance } from "@automovie/interface";

import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";

/** What a composition's saved cuts and syncs name, as the chain takes them. */
export interface IPlaygroundCues {
  /** The performer of each anchored action. */
  readonly anchors: ReadonlyMap<string, string>;

  /** Where an action ends: at its own event, at another's, or as the cut states. */
  until(
    cut: IAutoMovieIntent.IUntil,
    performer: string,
    id: string,
  ): NonNullable<IAutoMovieMotionPerformance.IAction["until"]>;

  /** What an action waits for. Undefined when it names neither a hit nor a track. */
  sync(
    sync: NonNullable<IPlaygroundComposition.IAction["sync"]>,
  ): IAutoMovieMotionPerformance.IStart | undefined;
}

/** Index the anchors of these performers and read the cues that name them. */
export function playgroundCues(
  performers: readonly Pick<IPlaygroundComposition.IPerformer, "subject" | "actions">[],
): IPlaygroundCues {
  const anchors: Map<string, string> = new Map();
  function index(subject: string, actions: readonly IPlaygroundComposition.IAction[]): void {
    for (const { anchor, over } of actions) {
      if (anchor !== undefined) anchors.set(anchor, subject);
      if (over !== undefined) index(subject, over);
    }
  }
  for (const { subject, actions } of performers) index(subject, actions);

  function cue(of: string, event?: string, occurrence?: number, offset?: number): IAutoMovieMotionPerformance.ICue {
    const performer: string | undefined = anchors.get(of);
    const later = offset === undefined ? {} : { offset };
    return performer === undefined
      ? { type: "cue", track: of, event: event ?? "", index: occurrence ?? 0, ...later }
      : { type: "instant", performer, anchor: of, name: event ?? null, ...later };
  }
  return {
    anchors,
    until: (cut, performer, id) => {
      if (cut.type === "anchor-event") return cue(cut.of, cut.event, cut.index);
      return cut.type === "event" ? { type: "instant", performer, anchor: id, name: cut.event } : cut;
    },
    sync: ({ hit, of, event, index: occurrence, latency, offset }) => {
      const delay = latency === undefined ? {} : { latency };
      if (hit !== undefined)
        return { type: "hit", ...hit, ...(offset === undefined ? {} : { offset }), ...delay };
      return of === undefined ? undefined : { ...cue(of, event, occurrence, offset), ...delay };
    },
  };
}
