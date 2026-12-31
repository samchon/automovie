import type {
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
} from "@automovie/interface";

import { IAutoMovieGeometryIdentityFormationSlotState } from "../../constants/IAutoMovieGeometryIdentityFormationSlotState";
import type { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import type { IHeldFormationSegment } from "./IHeldFormationSegment";
import { compareFormationSlotCues } from "./compareFormationSlotCues";
import { prepareFormationSlotSegment } from "./prepareFormationSlotSegment";
import { prepareFormationSlotVariation } from "./prepareFormationSlotVariation";
import { prepareHeldFormationSegments } from "./prepareHeldFormationSegments";

type Reader = AutoMovieGeometryPopulationFormation.IFormationSlotReader;

export function prepareSampleFormationSlotMotions(
  motions: readonly IAutoMovieFormationSlotMotion[],
  formation: string,
  slots: readonly number[],
): (slot: number) => Reader {
  const identity: Reader = Object.assign(
    (): IAutoMovieFormationSlotState => IAutoMovieGeometryIdentityFormationSlotState,
    { variation: (): null => null },
  );
  if (slots.length === 0 || motions.length === 0) return () => identity;

  const selected: Set<number> = new Set(slots);
  const bySlot: Map<number, IAutoMovieFormationSlotMotion[]> = new Map();
  for (const cue of motions) {
    if (cue.formation !== formation) continue;
    // All occurrences within one cue append to the same tail for that slot.
    for (const slot of cue.slots) {
      if (!selected.has(slot)) continue;
      const cues = bySlot.get(slot);
      if (cues === undefined) bySlot.set(slot, [cue]);
      else if (cues[cues.length - 1] !== cue) cues.push(cue);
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

  const readers = new Map<number, Reader>();
  // Slots often receive a whole sequence together. Only reuse a reader
  // when every cue in its source order matches, including simultaneous cues.
  const tracks = new Map<IAutoMovieFormationSlotMotion, {
    readonly cues: readonly IAutoMovieFormationSlotMotion[];
    readonly read: Reader;
  }>();
  for (const [slot, cues] of bySlot) {
    const first: IAutoMovieFormationSlotMotion = cues[0]!;
    const prior = tracks.get(first);
    if (prior !== undefined && cues.length === prior.cues.length &&
        cues.every((cue, index) => cue === prior.cues[index])) {
      readers.set(slot, prior.read);
      continue;
    }
    const ordered = cues.length === 1 ? cues : [...cues].sort(compareFormationSlotCues);
    const held = prepareHeldFormationSegments(
      ordered.map(segmentOf),
      IAutoMovieGeometryIdentityFormationSlotState,
    );
    const read: Reader = Object.assign(
      (t: number): IAutoMovieFormationSlotState => held(t),
      { variation: prepareFormationSlotVariation(ordered, held) },
    );
    readers.set(slot, read);
    tracks.set(first, { cues, read });
  }
  return (slot) => readers.get(slot) ?? identity;
}
