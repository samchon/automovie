import type { IAutoMovieTrack } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { IClipLink } from "./IClipLink";
import type { IClipNumber } from "./IClipNumber";
import type { IClipSecond } from "./IClipSecond";
import { constantClipTrack } from "./constantClipTrack";
import { visitClipReflections } from "./visitClipReflections";

/**
 * The seconds at which the recording says something: the keys of the tracks that are
 * read, both its ends, and the stated edges of touches.
 *
 * A track without interpolation jumps. Its value just before the jump is read one
 * tolerance of time earlier. Preserve the source partitions even when
 * their width is smaller than the time tolerance.
 */
export function listClipSeconds(
  { clip, map, tolerance }: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  numbers: readonly IClipNumber[],
  reflections?: Set<number>,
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
  for (const { track, component } of numbers) {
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
      visitClipReflections(track, clip.duration, tolerance.time, (before, after) => {
        found.push({ time: before, firm: true }, { time: after, firm: true });
        arrivals.add(after);
        reflections?.add(after);
      }, uncertain);
    const width: number = values.length / times.length;
    times.forEach((time, key) => {
      if (time < 0 || time > clip.duration) return;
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
