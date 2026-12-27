import type { IAutoMovieExportError } from "@automovie/interface";

import type { IDeliveryTrack } from "./IDeliveryTrack";
import { deliveryTrackError } from "./deliveryTrackError";
import { refineDeliveryTrack } from "./refineDeliveryTrack";
import { shareDeliveryRefinement } from "./shareDeliveryRefinement";

/**
 * Add keys to the sampled tracks until each stays within its tolerance at
 * every observed instant. An interval the file cannot divide further is told
 * and left as it is. The answer is false when the source gave no value.
 */
export function refineDelivery(
  name: string,
  start: number,
  tracks: readonly IDeliveryTrack[],
  cuts: readonly number[],
  sample: (time: number) => readonly Float64Array[] | null,
  tell: (error: IAutoMovieExportError) => void,
): boolean {
  const adaptive: IDeliveryTrack[] = [];
  const slots: number[] = [];
  for (let i: number = 0; i < tracks.length; ++i) {
    const track: IDeliveryTrack = tracks[i]!;
    if (track.channel.interpolation === "sampled") {
      adaptive.push(track);
      slots.push(i);
    }
  }
  if (!adaptive.length) return true;
  const slotCount: number = slots.length;
  const samples: Map<number, number[][]> = new Map();
  function read(slot: number, time: number): number[] | IAutoMovieExportError {
    let rows: number[][] | undefined = samples.get(time);
    if (!rows) {
      const frame: readonly Float64Array[] | null = sample(time);
      if (!frame) return deliveryTrackError("capacity", "limits.samples", time, "A complete probe",
        "Unable to retain the source pose.", "Check the source evaluator and its budgets.");
      rows = new Array<number[]>(slotCount);
      for (let s: number = 0; s < slotCount; ++s) {
        const src: Float64Array = frame[slots[s]!]!;
        const len: number = src.length;
        const copy: number[] = new Array<number>(len);
        for (let k: number = 0; k < len; ++k) copy[k] = src[k]!;
        rows[s] = copy;
      }
      samples.set(time, rows);
    }
    return rows[slot]!;
  }
  const splits: Map<number, Map<number, number>> = new Map();
  const foreign: boolean = adaptive.some(
    (track): boolean => track.keys.size < cuts.length,
  );
  let extended: boolean = false;
  let divisions: number = 0;
  let distinct: number = 0;
  function split(left: number, right: number, middle: number): void {
    const ends: Map<number, number> = splits.get(left) ?? new Map();
    ++divisions;
    if (ends.has(right)) return;
    ++distinct;
    ends.set(right, middle);
    splits.set(left, ends);
    extended = true;
  }
  for (let slot: number = 0; slot < adaptive.length; ++slot) {
    const track: IDeliveryTrack = adaptive[slot]!;
    const error: IAutoMovieExportError | null = refineDeliveryTrack(
      track,
      start,
      track.tolerance!,
      (time: number) => read(slot, time),
      name,
      tell,
      adaptive.length > 1 ? split : undefined,
      undefined,
      track.keys.size < cuts.length ? cuts : undefined,
    );
    if (error) return false;
  }
  // Each track splits an interval at most once. When every track split
  // every such interval, none survives for a peer to check.
  if (!foreign && divisions === distinct * adaptive.length) return true;
  let dirty: Set<number> | undefined;
  while (splits.size || foreign) {
    extended = false;
    const changed: Set<number> = new Set();
    const before: number = samples.size;
    const error: IAutoMovieExportError | null = shareDeliveryRefinement(
      adaptive,
      start,
      samples,
      splits,
      foreign ? cuts : [],
      (slot, interval): IAutoMovieExportError | null => {
        changed.add(slot);
        if (interval[3]) split(interval[0], interval[2], interval[1]);
        const track: IDeliveryTrack = adaptive[slot]!;
        return refineDeliveryTrack(
          track,
          start,
          track.tolerance!,
          (t: number) => read(slot, t),
          name,
          tell,
          split,
          interval,
        );
      },
      dirty,
    );
    if (error) return false;
    if (!changed.size) break;
    dirty = !extended && before === samples.size ? changed : undefined;
  }
  return true;
}
