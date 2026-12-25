import type {
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelShape,
} from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { arcSegments } from "../model-form/arcSegments";
import { ellipseAxes } from "../model-form/ellipseAxes";
import { roundSegments } from "../model-form/roundSegments";
import { torusPlan } from "../model-form/torusPlan";

/**
 * Give another shape of a formed part the same default round divisions as the
 * part's own shape when the other shape leaves them unstated.
 */
export function matchFormingShape(
  other: IAutoMovieModelShape,
  own: IAutoMovieModelShape,
): IAutoMovieModelShape {
  if (other.type !== own.type) return other;
  switch (own.type) {
    case "tube": {
      const target = other as Extract<IAutoMovieModelShape, { type: "tube" }>;
      if (target.segments !== undefined || own.stations.length === 0)
        return other;
      const around: number = own.arc ? own.arc.to - own.arc.from : 360;
      const start: number = own.arc?.from ?? 0;
      const radius: number = Math.max(...own.stations.map(({ outer }) => outer));
      const segments: number = Math.max(
        3,
        own.segments ?? roundSegments(radius, around, { from: start, touch: own.radii }),
      );
      return { ...target, segments };
    }
    case "ring": {
      const target = other as Extract<IAutoMovieModelShape, { type: "ring" }>;
      if (target.segments !== undefined || own.profile.length === 0)
        return other;
      const around: number = own.arc ? own.arc.to - own.arc.from : 360;
      const start: number = own.arc?.from ?? 0;
      const radius: number = Math.max(...own.profile.map(({ x }) => x));
      const segments: number =
        own.segments ?? roundSegments(radius, around, { from: start, touch: own.radii });
      return { ...target, segments };
    }
    case "dome": {
      const target = other as Extract<IAutoMovieModelShape, { type: "dome" }>;
      if (target.longitudes !== undefined && target.latitudes !== undefined)
        return other;
      const around: number = own.arc ? own.arc.to - own.arc.from : 360;
      const start: number = own.arc?.from ?? 0;
      const maxRadius: number = Math.max(own.radii.x, own.radii.y, own.radii.z);
      const bands = (degrees: number, least: number): number =>
        roundSegments(maxRadius, degrees, {
          from: least,
          within: DRAWN_DEVIATION / 2,
          touch: own.touch ?? "vertex",
        });
      const longitudes: number =
        target.longitudes ?? own.longitudes ?? bands(around, start);
      const latitudes: number =
        target.latitudes ??
        own.latitudes ??
        bands(own.latitude.to - own.latitude.from, own.latitude.from);
      return { ...target, longitudes, latitudes };
    }
    case "torus": {
      const target = other as Extract<IAutoMovieModelShape, { type: "torus" }>;
      if (target.segments !== undefined || target.winds !== undefined)
        return other;
      return { ...target, segments: torusPlan(own).count };
    }
    case "extrusion": {
      const target = other as Extract<IAutoMovieModelShape, { type: "extrusion" }>;
      if (own.course || target.course) return other;
      const outer: readonly IAutoMovieModelOutlinePoint[] = matchOutlineArcs(
        target.outer,
        own.outer,
      );
      const holes: readonly (readonly IAutoMovieModelOutlinePoint[])[] | undefined =
        target.holes && own.holes && target.holes.length === own.holes.length
          ? target.holes.map((hole, i) => matchOutlineArcs(hole, own.holes![i]!))
          : target.holes;
      return { ...target, outer, ...(holes ? { holes } : {}) };
    }
    default:
      return other;
  }
}

function matchOutlineArcs(
  target: readonly IAutoMovieModelOutlinePoint[],
  own: readonly IAutoMovieModelOutlinePoint[],
): readonly IAutoMovieModelOutlinePoint[] {
  if (target.length !== own.length) return target;
  let changed: boolean = false;
  const matched: IAutoMovieModelOutlinePoint[] = target.map(
    (item: IAutoMovieModelOutlinePoint, i: number): IAutoMovieModelOutlinePoint => {
      const reference: IAutoMovieModelOutlinePoint = own[i]!;
      if (
        "center" in item &&
        item.segments === undefined &&
        "center" in reference
      ) {
        changed = true;
        return {
          ...item,
          segments: arcSegments(reference, ellipseAxes(reference)),
        };
      }
      return item;
    },
  );
  return changed ? matched : target;
}
