import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import type { ClipFindingReport } from "./ClipFindingReport";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import type { clipFinding } from "./clipFinding";

/**
 * Bring the tracks of a recording into order.
 *
 * A key that is damaged is taken out, and its neighbours are joined as if it had never been
 * written. The keys are sorted, and of two at one second the first one counts. A track of
 * which nothing is left is left out itself.
 */
export function settleClipTracks(
  clip: IAutoMovieClip,
  tell: ClipFindingReport,
): IAutoMovieClip {
  let { duration } = clip;
  if (duration < 0) {
    duration = clip.tracks.reduce(
      (last, { times }) => times.reduce((most, time) => Math.max(most, time), last),
      0,
    );
    tell({
      kind: "range",
      segments: ["clip", "duration"],
      value: clip.duration,
      expected: "A duration of at least 0",
      reason: `The recording lasts ${clip.duration} s. It is taken up to its last key, at ${duration} s.`,
      fix: "State its true duration.",
    });
  }
  const known: Set<string> = new Set();
  const tracks: IAutoMovieTrack[] = [];
  clip.tracks.forEach(
    (track, index) => {
      const { channel } = track;
      const name: string = channel.kind === "node"
        ? `${channel.path} of ${channel.node}`
        : channel.pointer;
      const add = (
        field: string,
        finding: Omit<Parameters<typeof clipFinding>[1], "segments">,
        severity?: "warning",
      ): void =>
        tell(
          { ...finding, segments: ["clip", "tracks", index, field] },
          severity,
        );
      if (known.has(name)) {
        add("channel", {
          kind: "duplicate",
          value: name,
          expected: "One track for each channel",
          reason: `Two tracks move ${name}. The first one counts.`,
          fix: "Join them into one track.",
        });
        return;
      }
      known.add(name);
      const settled: IAutoMovieTrack | null = settleTrack(
        track,
        name,
        duration,
        add,
      );
      if (settled) tracks.push(settled);
    },
  );
  return { ...clip, duration, tracks };
}

/** A complete source row, still identified by its original index. */
interface IKey {
  readonly time: number;
  readonly index: number;
  readonly length: number;
}

function settleTrack(
  track: IAutoMovieTrack,
  name: string,
  duration: number,
  add: (
    field: string,
    finding: Omit<Parameters<typeof clipFinding>[1], "segments">,
    severity?: "warning",
  ) => void,
): IAutoMovieTrack | null {
  const { channel, times, values, interpolation } = track;
  if (!times.length) {
    add("times", {
      kind: "missing",
      value: 0,
      expected: "At least one key",
      reason: `The track for ${name} has no key and is left out.`,
      fix: "Take the track out.",
    });
    return null;
  }
  const parts: number = interpolation === "cubicspline" ? 3 : 1;
  const path: string | null = channel.kind === "node" ? channel.path : null;
  const width: number = path === "rotation"
    ? 4
    : path === "translation" || path === "scale"
      ? 3
      : Math.max(1, Math.floor(values.length / times.length / parts));
  const stride: number = parts * width;
  if (values.length !== times.length * stride)
    add("values", {
      kind: "range", value: values.length, expected: `${stride} numbers for each key`,
      reason: `The track for ${name} has ${values.length} numbers for ${times.length} keys. The keys count whose numbers are all there.`, fix: "State every number of each key.",
    });

  const keys: IKey[] = [];
  const turned = parts === 3 ? 4 : 0;
  let none = -1;
  let long: IKey | undefined;
  let late = -1;
  let ordered = true;
  let previous = -Infinity;
  for (let index = 0; index < times.length; ++index) {
    const time = times[index]!;
    // Incomplete rows still contribute clock diagnostics.
    if (late < 0 && (time < 0 || time > duration)) late = index;
    if (time < previous) ordered = false;
    previous = time;
    if ((index + 1) * stride > values.length) continue;
    let length = 1;
    if (path === "rotation") {
      const at = index * stride + turned;
      length = AutoMovieGeometryMath.hypot(values[at]!, values[at + 1]!, values[at + 2]!, values[at + 3]!);
      if (length === 0 || length === Infinity) {
        if (none < 0) none = index;
        continue;
      }
    }
    const key = { index, time, length };
    keys.push(key);
    // The tangents of a cubic belong to its unnormalized values.
    if (path === "rotation" && !long && parts === 1 && Math.abs(length - 1) > UNIT_TOLERANCE) long = key;
  }
  if (none >= 0)
    add("values", { kind: "range", value: none, expected: "Quaternions of length 1", reason: `Key ${none} of ${name} is no attitude and is taken out.`, fix: "Write the attitude that was recorded." });
  if (long) {
    add(
      "values",
      {
        kind: "range",
        value: long.index,
        expected: `Quaternions of length 1 within ${UNIT_TOLERANCE}`,
        reason: `Key ${long.index} of ${name} has a length of ${long.length}. It is brought to 1.`,
        fix: "Bring each quaternion to unit length.",
      },
      "warning",
    );
  }
  if (late >= 0)
    add("times", { kind: "range", value: times[late]!, expected: `Seconds from 0 to ${duration}`, reason: `Key ${late} of ${name} stands at ${times[late]!} s, where the recording is not played.`, fix: "State the true duration, or take the key out." });
  if (!ordered)
    add("times", { kind: "range", value: null, expected: "Rising seconds", reason: `The keys of ${name} are out of order. They are sorted.`, fix: "Sort the keys." }, "warning");
  // A sort keeps the order of equal seconds, so the first one written stays.
  if (!ordered) keys.sort((one, other) => one.time - other.time);
  const kept: number[] = [];
  const packed: number[] = [];
  let twice: IKey | undefined;
  for (const [i, key] of keys.entries()) {
    if (i && key.time <= keys[i - 1]!.time) {
      if (key.time === keys[i - 1]!.time) twice ??= key;
      continue;
    }
    kept.push(key.time);
    const offset = stride * key.index;
    if (long) {
      for (let k = 0; k < stride; ++k) packed.push(values[offset + k]! / key.length);
    } else {
      for (let k = 0; k < stride; ++k) packed.push(values[offset + k]!);
    }
  }
  if (twice)
    add("times", { kind: "duplicate", value: twice.time, expected: "One key at a second", reason: `Two keys of ${name} stand at ${twice.time} s. The first one counts.`, fix: "Take one of them out." });
  if (!kept.length) {
    add("times", {
      kind: "missing",
      value: 0,
      expected: "At least one whole key",
      reason: `No key of ${name} can be read, so the track is left out.`,
      fix: "Write the keys that were recorded.",
    });
    return null;
  }
  return {
    ...track,
    times: kept,
    values: packed,
  };
}
