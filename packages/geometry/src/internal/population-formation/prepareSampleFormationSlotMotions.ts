import type {
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
} from "@automovie/interface";

import { IAutoMovieGeometryIdentityFormationSlotState } from "../../constants/IAutoMovieGeometryIdentityFormationSlotState";
import type { IHeldFormationSegment } from "./IHeldFormationSegment";
import { compareFormationSlotCues } from "./compareFormationSlotCues";
import { prepareFormationSlotSegment } from "./prepareFormationSlotSegment";
import { prepareHeldFormationSegments } from "./prepareHeldFormationSegments";

export function prepareSampleFormationSlotMotions(
  motions: readonly IAutoMovieFormationSlotMotion[],
  formation: string,
  slots: readonly number[],
): (slot: number) => (t: number) => IAutoMovieFormationSlotState {
  const identity = (): IAutoMovieFormationSlotState =>
    IAutoMovieGeometryIdentityFormationSlotState;
  if (slots.length === 0 || motions.length === 0) return () => identity;

  const selected: Set<number> = new Set(slots);
  const bySlot: Map<number, IAutoMovieFormationSlotMotion[]> = new Map();
  for (const cue of motions) {
    if (cue.formation !== formation) continue;
    for (const slot of new Set(cue.slots)) {
      if (!selected.has(slot)) continue;
      const cues = bySlot.get(slot);
      if (cues === undefined) bySlot.set(slot, [cue]);
      else cues.push(cue);
    }
  }

  const segments = new Map<
    IAutoMovieFormationSlotMotion,
    IHeldFormationSegment<IAutoMovieFormationSlotState>
  >();
  function segmentOf(
    cue: IAutoMovieFormationSlotMotion,
  ): IHeldFormationSegment<IAutoMovieFormationSlotState> {
    const prepared = segments.get(cue);
    if (prepared !== undefined) return prepared;
    const segment = prepareFormationSlotSegment(cue);
    segments.set(cue, segment);
    return segment;
  }

  const readers = new Map<number, (t: number) => IAutoMovieFormationSlotState>();
  for (const slot of selected) {
    const cues = bySlot.get(slot);
    if (cues === undefined) continue;
    cues.sort(compareFormationSlotCues);
    readers.set(
      slot,
      prepareHeldFormationSegments(
        cues.map(segmentOf),
        IAutoMovieGeometryIdentityFormationSlotState,
      ),
    );
  }
  return (slot) => readers.get(slot) ?? identity;
}
