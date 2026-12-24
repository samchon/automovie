import type { AutoMovieStagingFindingKind, IAutoMovieClip, IAutoMovieCompilerRegistry } from "@automovie/interface";

import { clipFinding } from "./clipFinding";

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

/** What is wrong with the tracks of a recording. */
export function admitClipTracks({ tracks, duration }: IAutoMovieClip, unit: number): readonly Finding[] {
  const findings: Finding[] = [];
  const known: Set<string> = new Set();
  tracks.forEach(({ channel, times, values, interpolation }, index) => {
    const add = (kind: Finding["kind"], field: string, value: Finding["value"], expected: string, reason: string, fix: string): void => {
      findings.push(clipFinding("error", { kind, segments: ["clip", "tracks", index, field], value, expected, reason, fix }));
    };
    const name: string = channel.kind === "node" ? `${channel.path} of ${channel.node}` : channel.pointer;
    if (known.has(name)) add("duplicate", "channel", name, "One track for each channel", `Two tracks move ${name}.`, "Join them into one track.");
    known.add(name);
    if (!times.length) add("missing", "times", 0, "At least one key", `The track for ${name} has no key.`, "Take the track out.");
    const late: number = times.findIndex((time, key) => !(time >= 0 && time <= duration) || (key > 0 && time <= times[key - 1]!));
    if (late >= 0) add("range", "times", times[late]!, `Rising seconds from 0 to ${duration}`, `Key ${late} of ${name} stands at ${times[late]!} s.`, "Sort the keys and state the true duration.");
    if (channel.kind !== "node" || !times.length) return;
    const parts: number = interpolation === "cubicspline" ? 3 : 1;
    const width: number = channel.path === "rotation" ? 4 : channel.path === "weights" ? values.length / times.length / parts : 3;
    if (width < 1 || width % 1 !== 0 || values.length !== times.length * parts * width) {
      add("range", "values", values.length, `${parts * Math.max(1, Math.round(width))} numbers for each key`, `The track for ${name} has ${values.length} numbers for ${times.length} keys.`, "State every number of each key.");
      return;
    }
    const lost: number = values.findIndex((value) => !Number.isFinite(value));
    if (lost >= 0) {
      add("range", "values", lost, "Finite numbers", `Number ${lost} of the values of ${name} is not finite.`, "Write the number that was recorded, or take its key out.");
      return;
    }
    if (channel.path !== "rotation") return;
    const wrong: number = times.findIndex((_, key) => {
      const first: number = 4 * (parts * key + (parts === 3 ? 1 : 0));
      const length: number = Math.hypot(...values.slice(first, first + 4));
      return parts === 3 ? length === 0 : Math.abs(length - 1) > unit;
    });
    if (wrong >= 0) add("range", "values", wrong, `Quaternions of length 1 within ${unit}`, `Key ${wrong} of ${name} is no attitude.`, "Bring each quaternion to unit length.");
  });
  return findings;
}
