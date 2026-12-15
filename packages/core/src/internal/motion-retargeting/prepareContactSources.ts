import type {
  AutoMovieHumanoidBone,
  IAutoMovieKeyframe,
} from "@automovie/interface";

import { AutoMovieCoreKeyframeSearch } from "../../math/AutoMovieCoreKeyframeSearch";
import type { IAutoMovieContactWindow } from "./IAutoMovieContactWindow";
import type { IContactPoint } from "./IContactPoint";
import type { IContactSources } from "./IContactSources";
import type { prepareEffectors } from "./prepareEffectors";

/**
 * Bind source FK to the contacts needed between successive window boundaries.
 *
 * Godot 7c97c297 separates RetargetModifier3D::cache_rests from pose reads.
 * Here each clip supplies the key times for inclusive hand contacts. Even
 * an empty demand must admit all joints before any ground query.
 */
export function prepareContactSources(
  windows: readonly IAutoMovieContactWindow[],
  bind: (names: AutoMovieHumanoidBone[]) => ReturnType<typeof prepareEffectors>,
): (frames: readonly IAutoMovieKeyframe[]) => IContactSources {
  const feet: AutoMovieHumanoidBone[] = [];
  const names: Set<AutoMovieHumanoidBone> = new Set();
  for (const { chain, window } of windows) {
    names.add(chain.effector);
    if (window === null) feet.push(chain.effector);
  }
  if (feet.length === windows.length) {
    const read: ReturnType<typeof prepareEffectors> = bind(feet);
    const ranges: IContactSources["ranges"] = windows.map((): null => null);
    return (frames: readonly IAutoMovieKeyframe[]): IContactSources => ({
      ranges,
      points: frames.map(
        (frame: IAutoMovieKeyframe): (IContactPoint | undefined)[] =>
          read(frame.pose),
      ),
    });
  }
  const ordered: AutoMovieHumanoidBone[] = [...names];
  return (frames: readonly IAutoMovieKeyframe[]): IContactSources => {
    const timeAt: (index: number) => number = (index: number): number =>
      frames[index]!.time;
    const first: (t: number) => number =
      AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(frames.length, timeAt);
    const after: (t: number) => number =
      AutoMovieCoreKeyframeSearch.prepareFirstAfter(frames.length, timeAt);
    const ranges: IContactSources["ranges"] = [];
    const changes: Map<number, [AutoMovieHumanoidBone, number][]> = new Map();
    function change(index: number, name: AutoMovieHumanoidBone, delta: number): void {
      const entries: [AutoMovieHumanoidBone, number][] | undefined = changes.get(index);
      if (entries === undefined) changes.set(index, [[name, delta]]);
      else entries.push([name, delta]);
    }
    for (const { chain, window } of windows) {
      if (window === null) {
        ranges.push(null);
        continue;
      }
      const start: number = first(window.start);
      const end: number = after(window.end);
      ranges.push([start, end]);
      if (start >= end) continue;
      change(start, chain.effector, 1);
      if (end < frames.length) change(end, chain.effector, -1);
    }

    // Overlapping declarations keep the branch until the last one ends.
    const active: Map<AutoMovieHumanoidBone, number> = new Map();
    for (const foot of feet) active.set(foot, 1);
    const readers: Map<string, ReturnType<typeof prepareEffectors>> = new Map();
    const points: IContactSources["points"] = [];
    let read: ReturnType<typeof prepareEffectors> | undefined;
    for (const [index, frame] of frames.entries()) {
      const events: [AutoMovieHumanoidBone, number][] | undefined = changes.get(index);
      if (events !== undefined || read === undefined) {
        for (const [name, delta] of events ?? [])
          active.set(name, (active.get(name) ?? 0) + delta);
        const requested: AutoMovieHumanoidBone[] = ordered.filter(
          (name: AutoMovieHumanoidBone): boolean => (active.get(name) ?? 0) > 0,
        );
        const key: string = requested.join(",");
        read = readers.get(key);
        if (read === undefined) {
          read = bind(requested);
          readers.set(key, read);
        }
      }
      points.push(read(frame.pose));
    }
    return { points, ranges };
  };
}
