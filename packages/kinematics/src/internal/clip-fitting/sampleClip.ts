import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieTolerance } from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { ClipFrameReader } from "./ClipFrameReader";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipNumber } from "./IClipNumber";
import type { IClipRate } from "./IClipRate";
import type { IClipSecond } from "./IClipSecond";
import { constantClipTrack } from "./constantClipTrack";
import { joinClipTurns } from "./joinClipTurns";
import { measureFrameRate } from "./measureFrameRate";
import { prepareClipInterpolation } from "./prepareClipInterpolation";
import { selectClipLinks } from "./selectClipLinks";

/**
 * Read the recording at its own seconds and between them until cubics through the samples
 * follow it.
 *
 * An interval is halved while an interior sample misses by more than half the error.
 * A cubic can cross its chord in the middle and turn on both sides. Check the middle
 * of each half then, and keep those readings for the children of a split.
 *
 * These readings only choose the samples. What lies between them is proved later, by `prepareGapProof`.
 *
 * @param read Reads the recording at a second.
 * @param error Greatest errors in the lengths of the recording. The keys take the other half.
 */
export function sampleClip(
  read: ClipFrameReader,
  links: readonly IClipLink[],
  numbers: readonly IClipNumber[],
  seconds: readonly IClipSecond[],
  error: IAutoMovieTolerance,
  unresolved?: () => void,
): readonly IClipFrame[] {
  // Store the two limits at one instant. Every interval of positive
  // duration has its own continuous endpoints, even at another track's cut.
  const samples: IClipFrame[] = [];
  for (const [i, second] of seconds.entries()) {
    samples.push(read(second.time, false));
    if (second.jumps) samples.push(read(seconds[i + 1]!.time, true, second.time));
  }
  if (numbers.length === 0 && links.every(({ used, translation, rotation, scale }) =>
    !used || [translation, rotation, scale].every((track) => !track || constantClipTrack(track))))
    return samples;
  const cubic = (track: IClipLink["translation"]): boolean =>
    track?.interpolation === "cubicspline" && track.times.length > 1;
  const curved: boolean = numbers.some(({ track }) => cubic(track)) ||
    links.some(({ used, translation, rotation, scale }) =>
      used && (cubic(translation) || cubic(rotation) || cubic(scale) ||
        (rotation?.interpolation === "linear" && rotation.values.some((
          value,
          i,
        ) => value !== rotation.values[i % 4]))),
    );
  // The clock tolerance locates a transition. It cannot certify that
  // the angular excursion within a short continuous piece is small.
  const turns = links.some(({ used, rotation }) => used && rotation &&
    rotation.interpolation !== "step" && !constantClipTrack(rotation));
  const stretch = (frame: IClipFrame, middle?: IClipFrame): IStretch => ({
    frame, middle, left: undefined, right: undefined, before: undefined, after: undefined, rate: undefined,
  });
  const initial = samples.map((frame) => stretch(frame));
  for (const [i, node] of initial.entries()) {
    node.before = initial[i - 1];
    node.after = initial[i + 1];
  }
  const selected = selectClipLinks(links);
  const rate = (node: IStretch): IClipRate => {
    if (node.rate) return node.rate;
    const local = [node.before?.before, node.before, node, node.after, node.after?.after]
      .filter((item) => item !== undefined);
    node.rate = measureFrameRate(links, local.map((item) => item.frame), local.indexOf(node), selected);
    return node.rate;
  };
  let dirty = new Set(initial.slice(0, -1));
  // Allow one full three-probe check per source interval plus the
  // same refinement budget as the continuous turn proof. Retain every
  // confirmed split in the last round, even when the next probe is refused.
  let remaining = 3 * (4096 + initial.length - 1);
  let exhausted = false;
  while (dirty.size && !exhausted) {
    const split: IStretch[] = [];
    for (const node of dirty) {
      const { frame } = node;
      const next = node.after!;
      const to = next.frame;
      const half = (to.time - frame.time) / 2;
      const middle = frame.time + half;
      if (frame.jumps || (!turns && half < error.time) || middle <= frame.time || middle >= to.time)
        continue;
      const misses = (sample: IClipFrame): boolean =>
        differs(selected.active, numbers, frame, rate(node), sample, to, rate(next), error);
      if (!node.middle && --remaining < 0) {
        exhausted = true;
        break;
      }
      node.middle ??= read(middle, false);
      if (misses(node.middle)) split.push(node);
      else if (curved) {
        if (!node.left && --remaining < 0) {
          exhausted = true;
          break;
        }
        node.left ??= read(frame.time + (middle - frame.time) / 2, false);
        if (misses(node.left)) split.push(node);
        else {
          if (!node.right && --remaining < 0) {
            exhausted = true;
            break;
          }
          node.right ??= read(middle + (to.time - middle) / 2, false);
          if (misses(node.right)) split.push(node);
        }
      }
    }
    dirty = new Set();
    for (const node of split) {
      const next = node.after!;
      const middle = stretch(node.middle!, node.right);
      node.middle = node.left;
      node.left = undefined;
      node.right = undefined;
      middle.before = node;
      middle.after = next;
      node.after = middle;
      next.before = middle;
      // Only two neighbours in either direction can supply a rate.
      for (const item of [node.before, node, middle, next, next.after]) {
        if (!item) continue;
        item.rate = undefined;
        if (item.before) dirty.add(item.before);
        if (item.after) dirty.add(item);
      }
    }
  }
  if (exhausted) unresolved?.();
  samples.length = 0;
  for (let node: IStretch | undefined = initial[0]; node; node = node.after) samples.push(node.frame);
  return samples;
}

/** An interval of the recording that begins at `frame`. */
interface IStretch {
  readonly frame: IClipFrame;
  before: IStretch | undefined;
  after: IStretch | undefined;
  middle: IClipFrame | undefined;
  left: IClipFrame | undefined;
  right: IClipFrame | undefined;
  rate: IClipRate | undefined;
}

/** Whether the cubics between two samples miss a reading between them. */
function differs(
  active: readonly number[],
  numbers: readonly IClipNumber[],
  from: IClipFrame,
  fromRate: IClipRate,
  middle: IClipFrame,
  to: IClipFrame,
  toRate: IClipRate,
  error: IAutoMovieTolerance,
): boolean {
  const seconds: number = to.time - from.time;
  const at: number = middle.time - from.time;
  const read = prepareClipInterpolation(seconds, at);
  if (numbers.some((number, i) => Math.abs(read(
    from.numbers[i]!, fromRate.numbers[i]!, to.numbers[i]!, toRate.numbers[i]!,
  ) - middle.numbers[i]!) > number.error / 2)) return true;
  const place = (axis: number, packed: number) =>
    read(from.places[axis]!, fromRate.places[packed]!, to.places[axis]!, toRate.places[packed]!);
  return active.some((link, i) => {
    const p = 3 * link;
    const k = 3 * i;
    const position = AutoMovieGeometryVector3.create(place(p, k), place(p + 1, k + 1), place(p + 2, k + 2));
    if (AutoMovieGeometryVector3.distance(position, vectorAt(middle.places, p)) > error.distance / 2) return true;
    const turn = joinClipTurns(
      quaternionAt(from.turns, 4 * link), vectorAt(fromRate.turning, k),
      quaternionAt(to.turns, 4 * link), vectorAt(toRate.turning, k),
    );
    return AutoMovieGeometryMath.degrees(AutoMovieGeometryQuaternion.angle(turn(read), quaternionAt(middle.turns, 4 * link))) > error.angle / 2;
  });
}
