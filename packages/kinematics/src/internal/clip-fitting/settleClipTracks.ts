import { AutoMovieGeometryMath as M } from "@automovie/geometry";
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
  if (!(duration >= 0 && duration < Infinity)) {
    duration =
      clip.tracks.reduce((last, { times }) => times.reduce((
      most,
      time,
    ) => (time < Infinity ? Math.max(most, time) : most), last), 0);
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
  const tracks: readonly IAutoMovieTrack[] = clip.tracks.flatMap(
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
        return [];
      }
      known.add(name);
      const settled: IAutoMovieTrack | null = settleTrack(
        track,
        name,
        duration,
        add,
      );
      return settled ? [settled] : [];
    },
  );
  return { ...clip, duration, tracks: [...tracks] };
}

/** One key with all numbers that belong to it. */
interface IKey {
  readonly time: number;
  readonly row: readonly number[];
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

  const all: readonly IKey[] = times.map((time, key) => ({
    time,
    row: values.slice(stride * key, stride * (key + 1)),
  }));
  const lost: number = values.findIndex((value) => !Number.isFinite(value));
  if (lost >= 0)
    add("values", { kind: "range", value: lost, expected: "Finite numbers", reason: `Number ${lost} of the values of ${name} is not finite. Its key is taken out.`, fix: "Write the number that was recorded." });
  const turned: number = 4 * (parts === 3 ? 1 : 0);
  const lengthOf = ({ row }: IKey): number => M.hypot(
    row[turned]!,
    row[turned + 1]!,
    row[turned + 2]!,
    row[turned + 3]!,
  );
  const whole: readonly IKey[] = all.filter(
    ({ row }) => row.length === stride && row.every(Number.isFinite),
  );
  const none: IKey | undefined = path === "rotation"
    ? whole.find((key) => lengthOf(key) === 0)
    : undefined;
  if (none)
    add("values", { kind: "range", value: all.indexOf(none), expected: "Quaternions of length 1", reason: `Key ${all.indexOf(none)} of ${name} is no attitude and is taken out.`, fix: "Write the attitude that was recorded." });
  let keys: readonly IKey[] = none
    ? whole.filter((key) => lengthOf(key) > 0)
    : whole;
  // The tangents of a cubic track belong to its numbers as they are, and a reading brings those to unit length.
  const long: IKey | undefined = path === "rotation" && parts === 1
    ? keys.find((key) => Math.abs(lengthOf(key) - 1) > UNIT_TOLERANCE)
    : undefined;
  if (long) {
    add(
      "values",
      {
        kind: "range",
        value: all.indexOf(long),
        expected: `Quaternions of length 1 within ${UNIT_TOLERANCE}`,
        reason: `Key ${all.indexOf(long)} of ${name} has a length of ${lengthOf(long)}. It is brought to 1.`,
        fix: "Bring each quaternion to unit length.",
      },
      "warning",
    );
    keys = keys.map((key) => {
      const length: number = lengthOf(key);
      return { time: key.time, row: key.row.map((value) => value / length) };
    });
  }

  const late: number = times.findIndex(
    (time) => !(time >= 0 && time <= duration),
  );
  if (late >= 0)
    add("times", { kind: "range", value: times[late]!, expected: `Seconds from 0 to ${duration}`, reason: `Key ${late} of ${name} stands at ${times[late]!} s, where the recording is not played.`, fix: "State the true duration, or take the key out." });
  if (times.some((time, key) => key > 0 && time < times[key - 1]!))
    add("times", { kind: "range", value: null, expected: "Rising seconds", reason: `The keys of ${name} are out of order. They are sorted.`, fix: "Sort the keys." }, "warning");
  // A sort keeps the order of equal seconds, so the first one written stays.
  const sorted: readonly IKey[] = keys.filter(({ time }) => Number.isFinite(time)).sort(
    (one, other) => one.time - other.time,
  );
  const twice: IKey | undefined = sorted.find(
    ({ time }, key) => key > 0 && time === sorted[key - 1]!.time,
  );
  if (twice)
    add("times", { kind: "duplicate", value: twice.time, expected: "One key at a second", reason: `Two keys of ${name} stand at ${twice.time} s. The first one counts.`, fix: "Take one of them out." });
  const kept: readonly IKey[] = sorted.filter(
    ({ time }, key) => key === 0 || time > sorted[key - 1]!.time,
  );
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
    times: kept.map(({ time }) => time),
    values: kept.flatMap(({ row }) => row),
  };
}
