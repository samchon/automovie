import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClipFrame } from "./IClipFrame";
import type { IClipHold } from "./IClipHold";
import type { IClipLayout } from "./IClipLayout";
import type { IClipSpan } from "./IClipSpan";
import type { IClipTouch } from "./IClipTouch";
import { groupClipSpans } from "./groupClipSpans";
import { layClipSites } from "./layClipSites";
import { meanClipTurn } from "./meanClipTurn";
import type { prepareHoldSamples } from "./prepareHoldSamples";

/**
 * One place for every span: the constant with the least squared distance from the
 * recording, so the one that asks for the least correction.
 *
 * Sites on one link that touch in overlapping spans keep their true distances. They get
 * one turn and one shift in the plane, the least squares of both sets of places.
 *
 * @param seen The touching site seen from its support, read only within its spans.
 * @param holds What each touch holds, as its relation or else its site states it.
 */
export function fitContactPlaces(
  touches: readonly IClipTouch[],
  spans: readonly IClipSpan[],
  frames: readonly IClipFrame[],
  seen: (contact: number, frame: number) => IAutoMovieRigidTransform,
  holds: readonly IAutoMovieDirections[],
  interior?: ReturnType<typeof prepareHoldSamples>,
  reused?: (original: number, contact: number) => void,
): readonly IClipHold[] {
  const found: IClipHold[] = [];
  const frameCount: number = frames.length;
  for (const group of groupClipSpans(touches, spans)) {
    // One translated trajectory may serve several different directions.
    // Keep every axis needed by any of those consumers (x = 1, z = 2).
    let axes = 0;
    if (interior)
      for (const span of group) {
        const hold = holds[spans[span]!.contact]!;
        if (!free(hold.x)) axes |= 1;
        if (!free(hold.z)) axes |= 2;
        if (axes === 3) break;
      }
    const samplesBySpan: Map<number, ISample[]> = new Map();
    const paths = new Map<string, number>();
    for (const span of group) {
      const { during: { start, end }, contact, cutAfter, seconds } = spans[span]!;
      const touch = touches[contact]!;
      // Keep one sequence of samples per trajectory. Each occurrence still
      // contributes in its original order, including a site's own layout.
      if (interior && group.length > 1) {
        const path = JSON.stringify([start, end, cutAfter, seconds, touch.point, touch.support,
          touch.frame, touch.link, touch.entry.stands, touch.entry.scale]);
        const original = paths.get(path);
        if (original !== undefined) {
          samplesBySpan.set(span, samplesBySpan.get(original)!);
          reused?.(spans[original]!.contact, contact);
          continue;
        }
        paths.set(path, span);
      }
      // Binary-search the sorted frame timestamps for `[start, end]`.
      let low: number = 0;
      let high: number = frameCount;
      while (low < high) {
        const mid: number = (low + high) >> 1;
        if (frames[mid]!.time < start) low = mid + 1;
        else high = mid;
      }
      // A contact starts on the outgoing side of an event.
      const first = frames[low]?.jumps && frames[low + 1]?.time === start ? low + 1 : low;
      let last: number = first;
      while (last < frameCount && frames[last]!.time <= end) ++last;
      // The incoming side owns the final duration of a STEP. The sample
      // on the cut belongs to the next hold and cannot enter this mean.
      const ownList: ISample[] = [];
      const integrate = !!interior;
      const cut = cutAfter || (last > first + 1 && frames[last - 2]!.jumps);
      if (cut && !integrate) --last;
      const ratio = (spans[span]!.seconds ?? (end - start)) / (end - start);
      for (let frame: number = first; frame < last; ++frame) {
        const prevFrame: number = frame > first ? frame - 1 : frame;
        const nextFrame: number = frame + 1 < last ? frame + 1 : frame;
        const { position, rotation } = seen(contact, frame);
        const sample: ISample = {
          position,
          rotation,
          weight: (integrate ? 0 : (frames[nextFrame]!.time - frames[prevFrame]!.time) / 2) +
            (frame + 1 === last ? end - frames[frame]!.time : 0),
        };
        if (integrate && frame > first && frames[frame]!.time > frames[prevFrame]!.time) {
          const previous = ownList.at(-1)!;
          interior!(contact, prevFrame, previous, sample, (pose, weight, radius) => {
            const item: ISample = { position: pose.position, rotation: pose.rotation, weight: weight * ratio, radius };
            ownList.push(item);
          }, axes);
        }
        if (cut && integrate && frame + 1 === last) continue;
        ownList.push(sample);
      }
      samplesBySpan.set(span, ownList);
    }
    const layout: IClipLayout = layClipSites(
      group.map((span) => touches[spans[span]!.contact]!),
      samplesBySpan.get(group[0]!)![0]!.rotation,
    );
    const sum = (read: (sample: ISample, site: IAutoMovieVector3) => number): number => {
      let total = 0;
      if (paths.size === 0 || paths.size === group.length) {
        for (const [i, span] of group.entries())
          for (const sample of samplesBySpan.get(span)!)
            total += sample.weight * read(sample, layout.places[i]!);
        return total;
      }
      // A shared trajectory includes the site's link-local frame, so it
      // also has the same layout coordinates in every occurrence.
      const parts = new Map<ISample[], number>();
      for (const [i, span] of group.entries()) {
        const samples = samplesBySpan.get(span)!;
        let part = parts.get(samples);
        if (part === undefined) {
          part = 0;
          for (const sample of samples) part += sample.weight * read(sample, layout.places[i]!);
          parts.set(samples, part);
        }
        total += part;
      }
      return total;
    };
    const whole = sum(() => 1);
    const x = sum((sample) => sample.position.x) / whole;
    const z = sum((sample) => sample.position.z) / whole;
    const ownX = sum((_, site) => site.x) / whole;
    const ownZ = sum((_, site) => site.z) / whole;
    const along = sum(({ position }, site) =>
      (site.x - ownX) * (position.x - x) + (site.z - ownZ) * (position.z - z));
    const across = sum(({ position }, site) =>
      (site.x - ownX) * (position.z - z) - (site.z - ownZ) * (position.x - x));
    const angle: number = AutoMovieGeometryMath.atan2(across, along);

    const cosine = AutoMovieGeometryMath.cos(angle);
    const sine = AutoMovieGeometryMath.sin(angle);
    const results = new Map<readonly ISample[], Map<number, IClipHold>>();
    group.forEach((span, order) => {
      const gx: number = layout.places[order]!.x - ownX;
      const gz: number = layout.places[order]!.z - ownZ;
      const own: readonly ISample[] = samplesBySpan.get(span)!;
      const hold: IAutoMovieDirections = holds[spans[span]!.contact]!;
      const openX = free(hold.x);
      const openZ = free(hold.z);
      const mask = Number(openX) + 2 * Number(openZ) + 4 * Number(hold.y?.type === "rested");
      const byDirection = results.get(own) ?? new Map<number, IClipHold>();
      const known = byDirection.get(mask);
      if (known) {
        found[span] = { ...known, place: { ...known.place }, turn: { ...known.turn } };
        return;
      }
      const time: number = own.reduce((sum, { weight }) => sum + weight, 0);
      const place: IAutoMovieVector3 = {
        x: x + gx * cosine - gz * sine,
        y: own.reduce((sum, sample) => sum + sample.weight * sample.position.y, 0) / time,
        z: z + gx * sine + gz * cosine,
      };
      const height = hold.y?.type === "rested" ? place.y : 0;
      let slide = 0;
      let lift = 0;
      for (const { position } of own) {
        slide = Math.max(slide, AutoMovieGeometryMath.hypot(openX ? 0 : position.x - place.x, openZ ? 0 : position.z - place.z));
        lift = Math.max(lift, Math.abs(position.y - height));
      }
      if (!openX && !openZ)
        for (const { radius } of own) if (radius) slide = radius(place, slide);
      found[span] = {
        place, bent: layout.bent,
        turn: meanClipTurn(own.map((sample) => sample.rotation), own.map((
          { weight },
        ) => weight / time)),
        slide,
        lift,
      };
      byDirection.set(mask, found[span]!);
      results.set(own, byDirection);
    });
  }
  return found;
}

function free(direction: IAutoMovieDirection | undefined): boolean {
  return direction?.type === "open" || direction?.type === "bounded";
}

/** One sample of one touch with its part of the time. */
interface ISample {
  readonly position: IAutoMovieVector3;
  readonly rotation: IAutoMovieQuaternion;
  readonly weight: number;
  readonly radius?: (place: IAutoMovieVector3, known: number) => number;
}
