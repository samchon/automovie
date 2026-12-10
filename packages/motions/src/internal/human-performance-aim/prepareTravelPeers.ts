import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { findHumanPersonSlot } from "../action-placement/findHumanPersonSlot";
import { prepareReadHumanFrame } from "../frame-composition/prepareReadHumanFrame";
import { prepareHumanPerformanceFrameRoot } from "../human-performance-reading/prepareHumanPerformanceFrameRoot";
import { refuseHumanMissing } from "../human-performance-reading/refuseHumanMissing";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Bind already placed trajectories without demanding any unplaced action. */
export function prepareTravelPeers(
  self: IHumanPerformanceState,
  subject: string,
): NonNullable<IAutoMovieMotionHumanActionContext["prepareTravelPeers"]> {
  const prepared: Map<string, IAutoMovieMotionHumanActionContext.ITravelPeer | null> = new Map();
  return (asked: readonly string[] | "all"): readonly IAutoMovieMotionHumanActionContext.ITravelPeer[] => {
    const names: readonly string[] = asked === "all"
      ? self.people.map(({ performer }: IAutoMovieMotionHumanSegment.IPerson): string => performer.subject)
      : asked;
    const peers: IAutoMovieMotionHumanActionContext.ITravelPeer[] = [];
    for (const name of [...new Set(names)].sort()) {
      if (name === subject) continue;
      const cached: IAutoMovieMotionHumanActionContext.ITravelPeer | null | undefined =
        prepared.get(name);
      if (cached !== undefined) {
        if (cached !== null) peers.push(cached);
        continue;
      }
      const index: number = findHumanPersonSlot(self, name);
      if (index === -1)
        throw refuseHumanMissing(
          "performer",
          name,
          self.people.map(({ performer }: IAutoMovieMotionHumanSegment.IPerson): string => performer.subject),
          "avoid.subjects",
        );
      const person: IAutoMovieMotionHumanSegment.IPerson = self.people[index]!;
      if (person.segments.length === 0 && person.intended.length !== 0) {
        prepared.set(name, null);
        continue;
      }
      self.placement?.active?.readPerformers.add(name);
      const peer: IAutoMovieMotionHumanActionContext.ITravelPeer = {
        subject: name,
        body: person.performer.body,
        root: prepareHumanPerformanceFrameRoot(prepareReadHumanFrame({
          ...person,
          segments: person.segments.map(
            (segment: IAutoMovieMotionHumanSegment): IAutoMovieMotionHumanSegment => ({ ...segment }),
          ),
          ready: undefined,
          entered: undefined,
        })),
      };
      prepared.set(name, peer);
      peers.push(peer);
    }
    return peers;
  };
}
