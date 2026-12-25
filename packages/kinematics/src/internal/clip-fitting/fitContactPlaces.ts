import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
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

/**
 * One place for every span: the constant with the least squared distance from the
 * recording, so the one that asks for the least correction.
 *
 * Sites on one link that touch in overlapping spans keep their true distances. They get
 * one turn and one shift in the plane, the least squares of both sets of places.
 *
 * @param seen The touching site seen from its support, for each touch at each sample.
 * @param holds What each touch holds, as its relation or else its site states it.
 */
export function fitContactPlaces(
  touches: readonly IClipTouch[],
  spans: readonly IClipSpan[],
  frames: readonly IClipFrame[],
  seen: readonly (readonly IAutoMovieRigidTransform[])[],
  holds: readonly IAutoMovieDirections[],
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
      const ownList: ISample[] = [];
      for (let frame: number = first; frame < last; ++frame) {
        const prevFrame: number = frame > first ? frame - 1 : frame;
        const nextFrame: number = frame + 1 < last ? frame + 1 : frame;
        const sample: ISample = {
          span,
          frame,
          weight: (frames[nextFrame]!.time - frames[prevFrame]!.time) / 2,
        };
        ownList.push(sample);
        samples.push(sample);
      }
      samplesBySpan.set(span, ownList);
    }
    const at = ({ span, frame }: ISample): IAutoMovieRigidTransform => seen[spans[span]!.contact]![frame]!;
    const layout: IClipLayout = layClipSites(
      group.map((span) => touches[spans[span]!.contact]!),
      at(samples[0]!).rotation,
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
    const x: number = mean((sample) => at(sample).position.x);
    const z: number = mean((sample) => at(sample).position.z);
    const ownX: number = mean((sample) => site(sample).x);
    const ownZ: number = mean((sample) => site(sample).z);
    let along: number = 0;
    let across: number = 0;
    for (const sample of samples) {
      const { x: gx, z: gz } = site(sample);
      const { position } = at(sample);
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

    group.forEach((span, order) => {
      const gx: number = layout.places[order]!.x - ownX;
      const gz: number = layout.places[order]!.z - ownZ;
      const own: readonly ISample[] = samplesBySpan.get(span)!;
      const time: number = own.reduce((sum, { weight }) => sum + weight, 0);
      const place: IAutoMovieVector3 = {
        x: x + gx * M.cos(angle) - gz * M.sin(angle),
        y: own.reduce((sum, sample) => sum + sample.weight * at(sample).position.y, 0) / time,
        z: z + gx * M.sin(angle) + gz * M.cos(angle),
      };
      const hold: IAutoMovieDirections = holds[spans[span]!.contact]!;
      const free = (direction: IAutoMovieDirection | undefined): boolean => direction?.type === "open" || direction?.type === "bounded";
      found[span] = {
        place, bent: layout.bent,
        turn: meanClipTurn(own.map((sample) => at(sample).rotation), own.map((
          { weight },
        ) => weight / time)),
        slide: Math.max(...own.map((sample) => M.hypot(
          free(hold.x) ? 0 : at(sample).position.x - place.x,
          free(hold.z) ? 0 : at(sample).position.z - place.z,
        ))),
        lift: Math.max(...own.map((sample) => Math.abs(at(sample).position.y - (hold.y?.type === "rested" ? place.y : 0)))),
      };
    });
  }
  return found;
}

/** One sample of one touch with its part of the time. */
interface ISample {
  readonly span: number;
  readonly frame: number;
  readonly weight: number;
}
