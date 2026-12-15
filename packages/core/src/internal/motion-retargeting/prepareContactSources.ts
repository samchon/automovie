import type {
  AutoMovieHumanoidBone,
  IAutoMovieKeyframe,
} from "@automovie/interface";

import { AutoMovieCoreKeyframeSearch } from "../../math/AutoMovieCoreKeyframeSearch";
import type { IAutoMovieContactWindow } from "./IAutoMovieContactWindow";
import type { IContactBoundary } from "./IContactBoundary";
import type { IContactPoint } from "./IContactPoint";
import type { IContactSources } from "./IContactSources";
import type { prepareEffectors } from "./prepareEffectors";

/**
 * Bind source FK to the contacts needed between successive window boundaries.
 *
 * Godot 7c97c297 separates RetargetModifier3D::cache_rests from pose reads.
 * The rig and inclusive windows fix all reader choices. A clip supplies
 * only the keys at which those choices take effect. Even an empty demand
 * admits all joints before any ground query.
 */
export function prepareContactSources(
  windows: readonly IAutoMovieContactWindow[],
  bind: (names: AutoMovieHumanoidBone[]) => ReturnType<typeof prepareEffectors>,
): (frames: readonly IAutoMovieKeyframe[]) => IContactSources {
  const active: Map<AutoMovieHumanoidBone, number> = new Map();
  const events: IContactBoundary[] = [];
  const slots: ([number, number] | null)[] = [];
  for (const { chain, window } of windows) {
    const effector: AutoMovieHumanoidBone = chain.effector;
    if (!active.has(effector)) active.set(effector, 0);
    if (window === null) {
      active.set(effector, active.get(effector)! + 1);
      slots.push(null);
      continue;
    }
    const pair: [number, number] = [0, 0];
    slots.push(pair);
    events.push(
      { time: window.start, edge: 0, effector, slots: pair },
      { time: window.end, edge: 1, effector, slots: pair },
    );
  }
  const ordered: AutoMovieHumanoidBone[] = [...active.keys()];
  if (events.length === 0) {
    const read: ReturnType<typeof prepareEffectors> = bind(ordered);
    return (frames: readonly IAutoMovieKeyframe[]): IContactSources => ({
      ranges: slots.slice(),
      points: frames.map(
        (frame: IAutoMovieKeyframe): (IContactPoint | undefined)[] => read(frame.pose),
      ),
    });
  }
  events.sort((a: IContactBoundary, b: IContactBoundary): number =>
    a.time - b.time || a.edge - b.edge,
  );

  // The map only deduplicates bindings during preparation. The clip reader
  // uses a fixed schedule with at most two changes per hand declaration.
  const bindings: Map<string, ReturnType<typeof prepareEffectors>> = new Map();
  function current(): ReturnType<typeof prepareEffectors> {
    const requested: AutoMovieHumanoidBone[] = ordered.filter(
      (name: AutoMovieHumanoidBone): boolean => active.get(name)! > 0,
    );
    const key: string = requested.join(",");
    const found: ReturnType<typeof prepareEffectors> | undefined = bindings.get(key);
    if (found !== undefined) return found;
    const read: ReturnType<typeof prepareEffectors> = bind(requested);
    bindings.set(key, read);
    return read;
  }
  const times: number[] = [];
  const edges: (0 | 1)[] = [];
  const readers: ReturnType<typeof prepareEffectors>[] = [current()];
  for (let i: number = 0; i < events.length;) {
    const { time, edge }: IContactBoundary = events[i]!;
    const slot: number = times.length;
    times.push(time);
    edges.push(edge);
    // Apply simultaneous changes together. An overlap retains the effector
    // until its last covering declaration ends.
    do {
      const event: IContactBoundary = events[i++]!;
      event.slots[edge] = slot;
      active.set(event.effector, active.get(event.effector)! + (edge === 0 ? 1 : -1));
    } while (events[i]?.time === time && events[i]!.edge === edge);
    readers.push(current());
  }
  bindings.clear();
  active.clear();
  return (frames: readonly IAutoMovieKeyframe[]): IContactSources => {
    const timeAt: (index: number) => number = (index: number): number =>
      frames[index]!.time;
    const first: (t: number) => number =
      AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(frames.length, timeAt);
    const after: (t: number) => number =
      AutoMovieCoreKeyframeSearch.prepareFirstAfter(frames.length, timeAt);
    const limits: number[] = [];
    const points: IContactSources["points"] = [];
    for (let i: number = 0; i < readers.length; ++i) {
      const end: number = i === times.length
        ? frames.length
        : (edges[i] === 0 ? first : after)(times[i]!);
      limits.push(end);
      const read: ReturnType<typeof prepareEffectors> = readers[i]!;
      while (points.length < end) points.push(read(frames[points.length]!.pose));
    }
    return {
      points,
      ranges: slots.map(
        (pair: [number, number] | null): IContactSources["ranges"][number] =>
          pair === null ? null : [limits[pair[0]]!, limits[pair[1]]!],
      ),
    };
  };
}
