import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { IClipFrame } from "./IClipFrame";
import type { IClipNumber } from "./IClipNumber";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import { listNativeChannels } from "./listNativeChannels";
import { measurePoseRate } from "./measurePoseRate";
import { prepareClipNeighbours } from "./prepareClipNeighbours";

/**
 * The rates that the cubics have at each sample.
 *
 * A carrier and a mapped number whose tracks state their rates keep these. All others take them from the samples
 * beside them, and those of a chain that begins or ends a touch from its own side alone.
 *
 * @param channels The coordinate of each mapped channel.
 * @param keyTimes Seconds of the recording, where its samples are farther apart than those of the touches.
 * @param isMovedOnly Whether nothing but the place of the root changes.
 */
export function rateClipPoses({
  props: { rig, clip, map, tolerance }, frames, poses, channels, contactSides, keyTimes, travel, numbers, incoming,
  isMovedOnly,
}: {
  readonly props: AutoMovieKinematicsClipFitting.IProps;
  readonly frames: readonly IClipFrame[];
  readonly poses: readonly IClipPose[];
  readonly channels: readonly number[];
  readonly contactSides: ReadonlyMap<number, ReadonlyMap<number, -1 | 0 | 1>> | undefined;
  readonly keyTimes: ReadonlySet<number> | undefined;
  readonly travel: readonly Float64Array[] | undefined;
  readonly numbers: readonly IClipNumber[] | undefined;
  readonly incoming: ReadonlyMap<number, Float64Array> | undefined;
  readonly isMovedOnly: boolean;
}): readonly IClipPoseRate[] {
  // A stated edge may differ from a native key only by the rounding
  // of a sum (for instance a phase added to a period). Preserve both
  // instants, but never extrapolate the difference of two such poses
  // into the entire next interval. Share only their velocity stencil.
  const aliases = new Map<number, number>();
  if (keyTimes && contactSides?.size) {
    for (const i of contactSides.keys()) {
      const frame = frames[i]!;
      if (keyTimes.has(frame.time) || frame.jumps || frames[i - 1]?.jumps) continue;
      for (const j of [i - 1, i + 1]) {
        const key = frames[j];
        if (!key || !keyTimes.has(key.time) || key.jumps || frames[j - 1]?.jumps) continue;
        if (Math.abs(frame.time - key.time) < tolerance.time / 2 &&
            clip.duration + frame.time === clip.duration + key.time) aliases.set(i, j);
      }
    }
  }
  const order = aliases.size ? frames.flatMap((_, i) => aliases.has(i) ? [] : [i]) : undefined;
  const samples = order ? order.map((i) => frames[i]!) : frames;
  const targets = order ? order.map((i) => poses[i]!) : poses;
  const indexOf = order && new Map(order.map((i, k) => [i, k]));
  const neighbours = keyTimes && contactSides?.size ? prepareClipNeighbours(samples, keyTimes) : undefined;
  const native: ReadonlySet<number> = listNativeChannels(numbers);
  const analytic: ReadonlySet<number> | undefined = native.size
    ? new Set([...native].map((channel) => channels[channel]!))
    : undefined;
  const fixed = isMovedOnly ? { turning: new Float64Array(3), values: new Float64Array(rig.coordinates.length) } : undefined;
  const rates: readonly IClipPoseRate[] = frames.map((_, index) => {
    const rate = fixed && travel ? { ...fixed, travel: travel[index]! } : measurePoseRate(
      samples,
      targets,
      indexOf ? indexOf.get(aliases.get(index) ?? index)! : index,
      clip.loop === "repeat",
      contactSides?.get(index),
      neighbours,
      travel?.[index],
      analytic,
    );
    if (!travel) return rate;
    const arrival = frames[index]!.jumps || frames[index - 1]?.jumps
      ? undefined : incoming?.get(frames[index]!.time);
    return arrival ? { ...rate, incomingTravel: arrival } : rate;
  });
  // Mapped affine and Hermite tracks supply their rates. Even a piece too
  // short to split can have equal values and a substantial excursion.
  numbers?.forEach(({ track, width, component }, channel) => {
    const coordinate = channels[channel]!;
    if (!analytic?.has(coordinate)) return;
    const { factor, offset } = map.channels[channel]!;
    const { least, most } = rig.coordinates[coordinate]!;
    const { times, values } = track;
    const linear = track.interpolation === "linear";
    let key = 1;
    for (const [i, frame] of frames.entries()) {
      const { time, jumps } = frame;
      while (key < times.length - 1 && (times[key]! < time || (times[key] === time && !jumps))) ++key;
      const a = linear ? width * (key - 1) + component : 3 * width * (key - 1) + width + component;
      const b = a + (linear ? width : 3 * width);
      const h = times[key]! - times[key - 1]!;
      const u = (time - times[key - 1]!) / h;
      const v = linear ? (values[b]! - values[a]!) / h : values[a + width]!;
      const w = linear ? v : values[b - width]!;
      const held = (jumps && time === times[0]) ||
        (time === times.at(-1) && time < clip.duration && !jumps);
      const slope = held || u < 0 || u > 1 ? 0 : linear || u === 0 ? v : u === 1 ? w :
        6 * u * (1 - u) * (values[b]! - values[a]!) / h +
        (1 - u) * (1 - 3 * u) * v + u * (3 * u - 2) * w;
      const value = frame.numbers[channel]! * factor + offset;
      rates[i]!.values[coordinate] = value < least || value > most ? 0 : slope * factor;
    }
  });
  return rates;
}
