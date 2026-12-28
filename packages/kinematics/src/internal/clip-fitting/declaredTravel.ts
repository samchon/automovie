import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import { listClipSeconds } from "./listClipSeconds";
import { sweepClipLinks } from "./sweepClipLinks";

/**
 * Translation of an unparented carrier is already a sequence of Hermite
 * pieces after the rigid change of axes and uniform scaling. Its native
 * velocities (including both sides of a corner) enter key reduction in
 * readCarrierTravel. No other motion here needs an interior source sample.
 *
 * Each returned frame stores only the 3 carrier coordinates (`carrierOnly: true`),
 * keeping frame storage O(T) independent of the source rig's link count L.
 * Returned `places` views (static subarray into `compared.places`, shared per-key
 * step buffers, and per-key 24-byte buffers) have read-only lifetime within `fitClip`;
 * any consumer that mutates frame places must copy first.
 */
export function declaredTravel(
  props: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  compared: IClipFrame,
  joints: number,
): readonly IClipFrame[] | undefined {
  const { clip, map } = props;
  if (
    joints !== 1 ||
    map.slides.length ||
    map.channels.length ||
    map.contacts.length ||
    map.ends.length ||
    clip.loop === "repeat" ||
    !(Math.abs(clip.duration) < Infinity)
  )
    return undefined;
  const index = map.carrier === undefined ? 0 : links.findIndex(({ id }) => id === map.carrier);
  const link = links[index]!;
  if (
    link.parent >= 0 ||
    link.rotation ||
    link.scale ||
    links.some((other) => other.used && other !== link)
  )
    return undefined;
  const track = link.translation;
  if (
    track &&
    (track.times[0] !== 0 ||
      track.times.at(-1) !== clip.duration ||
      track.values.some((value) => !(Math.abs(value) < Infinity)) ||
      track.times.some((value) => !(Math.abs(value) < Infinity)))
  )
    return undefined;
  const posture = link.compare === link.rest.rotation
    ? compared
    : sweepClipLinks(links, (one) => one.rest);
  const restPlace: Float64Array = compared.places.subarray(3 * index, 3 * index + 3);
  const keyPlace = (key: number): Float64Array => {
    if (!track) return restPlace;
    const at = track.interpolation === "cubicspline" ? 9 * key + 3 : 3 * key;
    return Float64Array.of(track.values[at]!, track.values[at + 1]!, track.values[at + 2]!);
  };
  const frame = (time: number, jumps: boolean, places: Float64Array): IClipFrame => ({
    time,
    jumps,
    places,
    carrierOnly: true,
    turns: posture.turns,
    mirrors: posture.mirrors,
    numbers: compared.numbers,
  });
  if (!track)
    return clip.duration ? [frame(0, false, restPlace), frame(clip.duration, false, restPlace)] : [frame(0, false, restPlace)];
  if (track.interpolation !== "step")
    return track.times.map((t, i) => frame(t, false, keyPlace(i)));
  // Preserve the same pre-cut anchors and duplicated clocks as mixed
  // clips. The incoming side still owns the previous stored value.
  const seconds = listClipSeconds(props, links, []);
  const frames: IClipFrame[] = [];
  let key = 0;
  let cachedKey = -1;
  let cachedPlaces: Float64Array = restPlace;
  const placesFor = (k: number): Float64Array => {
    if (k !== cachedKey) {
      cachedKey = k;
      cachedPlaces = keyPlace(k);
    }
    return cachedPlaces;
  };
  for (const [i, { time, jumps }] of seconds.entries()) {
    while (key + 1 < track.times.length && track.times[key + 1]! <= time) ++key;
    const places = placesFor(key);
    frames.push(frame(time, false, places));
    if (jumps) frames.push(frame(seconds[i + 1]!.time, true, places));
  }
  return frames;
}
