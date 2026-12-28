import type { IAutoMovieTrack } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { ClipReflections } from "./ClipReflections";
import type { IClipLink } from "./IClipLink";
import type { IClipNumber } from "./IClipNumber";
import type { IClipSecond } from "./IClipSecond";
import { constantClipTrack } from "./constantClipTrack";
import { visitClipReflections } from "./visitClipReflections";

/**
 * The seconds at which the recording says something: the keys of the tracks that are
 * read, both its ends, and the stated edges of touches.
 *
 * Keep both limits of a discontinuity at the same second. The earlier
 * anchor preserves the time stencil of the preceding continuous span.
 */
export function listClipSeconds(
  { clip, map, tolerance }: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  numbers: readonly IClipNumber[],
  reflections?: ClipReflections,
  uncertain?: () => void,
): readonly IClipSecond[] {
  const tracks: ReadonlySet<IAutoMovieTrack> = new Set([
    ...links.flatMap(({ used, translation, rotation, scale }) => (used ? [translation, rotation, scale] : [])),
    ...numbers.map(({ track }) => track),
  ].filter((track) => track !== null));
  const found: { readonly time: number; readonly firm: boolean }[] = [
    { time: 0, firm: true },
    { time: clip.duration, firm: true },
  ];
  const arrivals: Set<number> = new Set();
  const mapped = new Map<IAutoMovieTrack, Set<number>>();
  for (const { track, component, inverted } of numbers) {
    if (inverted) for (const t of inverted) arrivals.add(t);
    const components = mapped.get(track) ?? new Set<number>();
    components.add(component);
    mapped.set(track, components);
  }
  const parents = new Set(links.filter((link) => link.used).map((link) => link.parent));
  const terminal = new Set(links.flatMap((link, i) => !parents.has(i) && link.scale ? [link.scale] : []));
  for (const track of tracks) {
    if (track.interpolation === "cubicspline" && !mapped.has(track) && constantClipTrack(track)) continue;
    const { times, values, interpolation, channel } = track;
    if (channel.kind === "node" && channel.path === "scale" && interpolation !== "step")
      visitClipReflections(track, clip.duration, tolerance.time, (time, axis, before, after) => {
        const group = reflections?.get(time) ?? [];
        if (group.some((event) => event.track === track && event.axis === axis)) uncertain?.();
        group.push({ track, axis, before, after });
        reflections?.set(time, group);
        found.push({ time, firm: true });
        if (before !== after) arrivals.add(time);
      }, uncertain);
    const width: number = values.length / times.length;
    const slope = (i: number, c: number) => (values[(i + 1) * width + c]! - values[i * width + c]!) /
      (times[i + 1]! - times[i]!);
    times.forEach((time, key) => {
      if (time < 0 || time > clip.duration) return;
      // Different tangents at one scalar key are independent pieces,
      // just as two different values at a STEP would be.
      if (interpolation !== "step" && time > 0 && time < clip.duration &&
          (channel.kind !== "node" || channel.path !== "rotation")) {
        for (const c of mapped.get(track) ?? []) {
          const left = key === 0 ? 0 : interpolation === "linear" ? slope(key - 1, c) : values[key * width + c]!;
          const right = key === times.length - 1 ? 0 : interpolation === "linear" ? slope(key, c)
            : values[key * width + 2 * width / 3 + c]!;
          if (left !== right) {
            arrivals.add(time);
            break;
          }
        }
      }
      let jumps: boolean = false;
      if (interpolation === "step" && key > 0) {
        const curBase: number = key * width;
        const prevBase: number = curBase - width;
        const antipodal = channel.kind === "node" && channel.path === "rotation" &&
          values.slice(curBase, curBase + width).every((x, c) => x === -values[prevBase + c]!);
        const rigid = terminal.has(track) &&
          values.slice(curBase, curBase + width).every((x, c) => (x < 0) === (values[prevBase + c]! < 0));
        for (let c: number = 0; c < width; ++c) {
          if (((!antipodal && !rigid) || mapped.get(track)?.has(c)) && values[curBase + c] !== values[prevBase + c]) {
            jumps = true;
            break;
          }
        }
      }
      if (jumps) {
        found.push({ time: Math.max(time - tolerance.time, times[key - 1]!, 0), firm: true });
        arrivals.add(time);
      }
      found.push({ time, firm: true });
    });
  }
  for (const { when } of map.contacts)
    if (when.type === "stated")
      for (const { start, end } of when.spans)
      found.push({ time: start, firm: false }, { time: end, firm: false });
  found.sort((one, other) => one.time - other.time);
  const kept: { readonly time: number; readonly firm: boolean }[] = [];
  for (const second of found) {
    while (
      second.firm &&
      kept.length &&
      !kept.at(-1)!.firm &&
      second.time - kept.at(-1)!.time < tolerance.time / 2
    )
      kept.pop();
    const before: number = kept.at(-1)?.time ?? -Infinity;
    if (
      second.time > before &&
        (second.firm ||
        second.time - before >= tolerance.time / 2)
    )
      kept.push(second);
    else if (second.firm) kept[kept.length - 1] = second;
  }
  return kept.map(({ time }, index) => ({
    time,
    jumps: arrivals.has(kept[index + 1]?.time ?? -1),
  }));
}
