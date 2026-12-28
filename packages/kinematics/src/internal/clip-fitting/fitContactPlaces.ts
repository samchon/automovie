import { AutoMovieGeometryMath as M } from "@automovie/geometry";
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
): readonly IClipHold[] {
  const found: IClipHold[] = [];
  const frameCount: number = frames.length;
  for (const group of groupClipSpans(touches, spans)) {
    const samplesBySpan: Map<number, ISample[]> = new Map();
    const samples: ISample[] = [];
    for (const span of group) {
      const { start, end } = spans[span]!.during;
      // Binary-search the sorted frame timestamps for `[start, end]`.
      let low: number = 0;
      let high: number = frameCount;
      while (low < high) {
        const mid: number = (low + high) >> 1;
        if (frames[mid]!.time < start) low = mid + 1;
        else high = mid;
      }
      const first: number = low;
      let last: number = first;
      while (last < frameCount && frames[last]!.time <= end) ++last;
      // The incoming side owns the final duration of a STEP. The sample
      // on the cut belongs to the next hold and cannot enter this mean.
      const ownList: ISample[] = [];
      const contact = spans[span]!.contact;
      const integrate = interior && touches[contact]!.entry.when.type === "found";
      const cut = spans[span]!.cutAfter;
      if (cut && !integrate) --last;
      const ratio = (spans[span]!.seconds ?? (end - start)) / (end - start);
      for (let frame: number = first; frame < last; ++frame) {
        const prevFrame: number = frame > first ? frame - 1 : frame;
        const nextFrame: number = frame + 1 < last ? frame + 1 : frame;
        const { position, rotation } = seen(contact, frame);
        const sample: ISample = {
          span,
          position,
          rotation,
          weight: (integrate ? 0 : (frames[nextFrame]!.time - frames[prevFrame]!.time) / 2) +
            (frame + 1 === last ? end - frames[frame]!.time : 0),
        };
        if (integrate && frame > first) {
          const previous = ownList.at(-1)!;
          interior!(contact, prevFrame, previous, sample, (pose, weight) => {
            const item: ISample = { span, position: pose.position, rotation: pose.rotation, weight: weight * ratio };
            ownList.push(item);
            samples.push(item);
          });
        }
        if (cut && integrate && frame + 1 === last) continue;
        ownList.push(sample);
        samples.push(sample);
      }
      samplesBySpan.set(span, ownList);
    }
    const layout: IClipLayout = layClipSites(
      group.map((span) => touches[spans[span]!.contact]!),
      samples[0]!.rotation,
    );
    const spanOrder: Map<number, number> = new Map(
      group.map((span, order) => [span, order]),
    );
    const site = ({ span }: ISample): IAutoMovieVector3 =>
      layout.places[spanOrder.get(span)!]!;

    const whole: number = samples.reduce((sum, { weight }) => sum + weight, 0);
    const mean = (read: (sample: ISample) => number): number => samples.reduce((
      sum,
      sample,
    ) => sum + sample.weight * read(sample), 0) /
      whole;
    const x: number = mean((sample) => sample.position.x);
    const z: number = mean((sample) => sample.position.z);
    const ownX: number = mean((sample) => site(sample).x);
    const ownZ: number = mean((sample) => site(sample).z);
    let along: number = 0;
    let across: number = 0;
    for (const sample of samples) {
      const { x: gx, z: gz } = site(sample);
      const { position } = sample;
      along +=
        sample.weight * ((gx -
        ownX) * (position.x -
        x) +
        (gz -
        ownZ) * (position.z -
        z));
      across +=
        sample.weight * ((gx -
        ownX) * (position.z -
        z) -
        (gz -
        ownZ) * (position.x -
        x));
    }
    const angle: number = M.atan2(across, along);

    const cosine = M.cos(angle);
    const sine = M.sin(angle);
    group.forEach((span, order) => {
      const gx: number = layout.places[order]!.x - ownX;
      const gz: number = layout.places[order]!.z - ownZ;
      const own: readonly ISample[] = samplesBySpan.get(span)!;
      const time: number = own.reduce((sum, { weight }) => sum + weight, 0);
      const place: IAutoMovieVector3 = {
        x: x + gx * cosine - gz * sine,
        y: own.reduce((sum, sample) => sum + sample.weight * sample.position.y, 0) / time,
        z: z + gx * sine + gz * cosine,
      };
      const hold: IAutoMovieDirections = holds[spans[span]!.contact]!;
      const free = (direction: IAutoMovieDirection | undefined): boolean => direction?.type === "open" || direction?.type === "bounded";
      const openX = free(hold.x);
      const openZ = free(hold.z);
      const height = hold.y?.type === "rested" ? place.y : 0;
      let slide = 0;
      let lift = 0;
      for (const { position } of own) {
        slide = Math.max(slide, M.hypot(openX ? 0 : position.x - place.x, openZ ? 0 : position.z - place.z));
        lift = Math.max(lift, Math.abs(position.y - height));
      }
      found[span] = {
        place, bent: layout.bent,
        turn: meanClipTurn(own.map((sample) => sample.rotation), own.map((
          { weight },
        ) => weight / time)),
        slide,
        lift,
      };
    });
  }
  return found;
}

/** One sample of one touch with its part of the time. */
interface ISample {
  readonly span: number;
  readonly position: IAutoMovieVector3;
  readonly rotation: IAutoMovieQuaternion;
  readonly weight: number;
}
