import type { IAutoMoviePhysicalOwnershipEvent } from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";

export namespace samplePhysicalOwnership {
  /*
   * Resolve the last causal native authority change for one segment. Live caches
   * and solver-free archives share this exact arbitrary-time selection; no
   * authored clock reconstructs contact activation or return completion.
   */
  export function prepareSamplePhysicalOwnership(
    events: readonly IAutoMoviePhysicalOwnershipEvent[],
    duration: number,
  ): (
    body: string,
    bone: string,
  ) => (t: number) => IAutoMoviePhysicalOwnershipEvent["kind"] {
    return (body, bone) => {
      return (t): IAutoMoviePhysicalOwnershipEvent["kind"] => {
        if (!(t >= 0 && t <= duration))
          throw new Error("Physics ownership read outside completed film");
        for (let index: number = events.length - 1; index >= 0; index--) {
          const entry: IAutoMoviePhysicalOwnershipEvent = events[index]!;
          if (entry.body === body && entry.bone === bone && entry.time <= t)
            return entry.kind;
        }
        throw new Error(`Physics ownership segment missing: ${body}/${bone}`);
      };
    };
  }

  /*
   * Index completed ownership histories by segment. Walking the input backward
   * preserves the last-listed winner even when two events share a time.
   */
  export function prepareCompletedPhysicalOwnership(
    events: readonly IAutoMoviePhysicalOwnershipEvent[],
    duration: number,
  ): ReturnType<typeof samplePhysicalOwnership.prepareSamplePhysicalOwnership> {
    type ITransition = Pick<IAutoMoviePhysicalOwnershipEvent, "time" | "kind">;
    const segments = new Map<string, Map<string, ITransition[]>>();
    for (let index = events.length - 1; index >= 0; --index) {
      const { body, bone, time, kind } = events[index]!;
      let bones = segments.get(body);
      if (bones === undefined) segments.set(body, bones = new Map());
      let transitions = bones.get(bone);
      if (transitions === undefined) bones.set(bone, transitions = []);
      const last = transitions.at(-1);
      if (!Number.isNaN(time) && (last === undefined || time < last.time))
        transitions.push({ time, kind });
    }
    const readers = new Map<string, Map<string, (t: number) => ITransition | undefined>>();
    for (const [body, bones] of segments) {
      readers.set(
        body,
        new Map(
          [...bones].map(([bone, transitions]) => {
            transitions.reverse();
            const after = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
              transitions.length,
              (index) => transitions[index]!.time,
            );
            return [bone, (t: number) => transitions[after(t) - 1]] as const;
          }),
        ),
      );
    }
    return (body, bone) => {
      const read = readers.get(body)?.get(bone);
      return (t) => {
        if (!(t >= 0 && t <= duration))
          throw new Error("Physics ownership read outside completed film");
        const transition = read?.(t);
        if (transition === undefined)
          throw new Error(`Physics ownership segment missing: ${body}/${bone}`);
        return transition.kind;
      };
    };
  }
}
