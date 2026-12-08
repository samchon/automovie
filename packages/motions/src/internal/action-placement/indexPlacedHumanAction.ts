import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanActionIndex } from "./IHumanActionIndex";

/** Index an admitted action according to placement order and role. */
export function indexPlacedHumanAction(
  state: Pick<IHumanPerformanceState, "index">,
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  riding: boolean,
  anchor: IAutoMovieMotionHumanPerformanceState.IPlacedSubject | undefined,
): void {
  const { index } = state;
  let actions: IHumanActionIndex | undefined = index.actions.get(person);
  if (actions === undefined) {
    actions = {
      occurrences: new Map(),
      segments: new Map(),
      overlays: new Map(),
    };
    index.actions.set(person, actions);
  }
  actions.occurrences.set(
    segment.id,
    (actions.occurrences.get(segment.id) ?? 0) + 1,
  );
  const placed: IHumanActionIndex["segments"] = riding
    ? actions.overlays
    : actions.segments;
  if (!placed.has(segment.entry)) placed.set(segment.entry, segment);
  if (anchor !== undefined) index.anchors.set(anchor.id, anchor);
}
