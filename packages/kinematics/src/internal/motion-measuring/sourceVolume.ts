import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSet,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ISubmergible } from "./ISubmergible";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import { listSolids } from "./listSolids";
import { prepareTrack } from "./prepareTrack";
import { rangeOf } from "./rangeOf";
import { sampleMeasure } from "./sampleMeasure";
import { sourceOpen } from "./sourceOpen";
import { speedRange } from "./speedRange";
import { submergeSolid } from "./submergeSolid";

/**
 * The volume of a solid, or of the solids of one link, that lies below the XZ plane of a
 * frame.
 *
 * Between two readings it changes by at most half of the surface times the way of its
 * points toward the plane, because a flat cut is never larger than the surface on either
 * side of it.
 */
export function sourceVolume(
  context: IMeasureContext,
  of: IAutoMovieResolvedSet,
  plane: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const parts: { readonly track: ITrack; readonly solid: ISubmergible }[] = [];
  for (const { body, links, solids } of of.parts)
    for (const [number, { solid, link }] of listSolids(context.staging.bodies[body]!.rig).entries()) {
      if (!links.includes(link) && !solids.includes(number)) continue;
      const prepared: ISubmergible | null = submergeSolid(solid);
      if (!prepared || solid.kind === "terrain") return sourceOpen("m3", `an inside of the solid ${solid.id}`);
      const frame: IAutoMovieResolvedFrame = { type: "fixed", body, link, site: -1, transform: solid.transform };
      parts.push({ track: prepareTrack(context, plane, frame, interval), solid: prepared });
    }
  if (parts.length === 0) return sourceOpen("m3", "a solid of the volume");
  const below = ({ below: read }: ISubmergible, { place, axes }: ITrackEnd): readonly [number, number] =>
    read(place[1]!, axes[1]!, axes[4]!, axes[7]!);
  const mean = ([least, most]: readonly [number, number]): number => (least + most) / 2;
  const read = (second: number, side: AutoMovieCompilerSide): IMeasureRange | IMeasureOpen => {
    let [least, most]: [number, number] = [0, 0];
    for (const { track, solid } of parts) {
      const end: ITrackEnd | IMeasureOpen = track.read(second, side);
      if ("type" in end) return end;
      const one = below(solid, end);
      [least, most] = [least + one[0], most + one[1]];
    }
    const value: number = mean([least, most]);
    return rangeOf({ least, most, first: value, last: value }, "proof");
  };
  return {
    unit: "m3",
    cuts: parts.flatMap(({ track }) => track.cuts),
    enclose: (start, end) => {
      const sum = { least: 0, most: 0, first: 0, last: 0 };
      for (const { track, solid } of parts) {
        const span = track.span(start, end);
        if ("type" in span) return span;
        const [from, to] = [below(solid, span.begin), below(solid, span.end)];
        const travel: number = (solid.surface / 2) * (span.speed + solid.arm * span.turning) * span.seconds;
        sum.least += Math.max(0, speedRange(from[0], to[0], travel)[0]);
        sum.most += Math.min(solid.whole[1], speedRange(from[1], to[1], travel)[1]);
        sum.first += mean(from);
        sum.last += mean(to);
        if (!(travel < Infinity)) return sampleMeasure(read, start, end, null);
      }
      return rangeOf(sum, "proof");
    },
    read,
  };
}
