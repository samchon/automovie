import type {
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelShape,
  IAutoMovieModelShapeTube,
  IAutoMovieVector2,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { arcSegments } from "../model-form/arcSegments";
import { ellipseAxes } from "../model-form/ellipseAxes";
import { expandTubeIntervals } from "../model-form/expandTubeIntervals";
import { outlineWays } from "../model-form/outlineWays";
import { ringProfileRadius } from "../model-form/ringProfileRadius";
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
  if (own.type === "tube" && other.type === "tube") {
    const stations: readonly IAutoMovieModelShapeTube.IStation[] =
      matchTubeRounds(other.stations, own.stations);
    if (other.segments !== undefined || own.stations.length === 0)
      return stations === other.stations ? other : { ...other, stations };
    const around: number = own.arc ? own.arc.to - own.arc.from : 360;
    const start: number = own.arc?.from ?? 0;
    const radius: number = Math.max(...own.stations.map(({ outer }) => outer));
    const segments: number = Math.max(
      3,
      own.segments ?? roundSegments(radius, around, { from: start, touch: own.radii }),
    );
    return {
      ...other,
      segments,
      ...(stations === other.stations ? {} : { stations }),
    };
  }
  if (own.type === "ring" && other.type === "ring") {
    if (own.profile.length === 0) return other;
    const around = own.arc ? own.arc.to - own.arc.from : 360;
    const segments = other.segments ?? own.segments ??
      roundSegments(ringProfileRadius(own.profile), around, {
        from: own.arc?.from ?? 0,
        touch: own.radii,
      });
    // The meridian samples must correspond as well as the sectors around Y.
    const matchArcs = other.profile.length === own.profile.length &&
      other.profile.some((item) => "center" in item && item.segments === undefined);
    if (!matchArcs && segments === other.segments) return other;
    const profile = matchArcs
      ? other.profile.map((item, i) => {
          const reference = own.profile[i]!;
          if ("center" in item && item.segments === undefined && "center" in reference)
            return {
              ...item,
              segments: reference.segments ?? arcSegments(reference, ellipseAxes(reference)),
            };
          return item;
        })
      : other.profile;
    return { ...other, segments, profile };
  }
  if (own.type === "dome" && other.type === "dome") {
    if (other.longitudes !== undefined && other.latitudes !== undefined)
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
      other.longitudes ?? own.longitudes ?? bands(around, start);
    const latitudes: number =
      other.latitudes ??
      own.latitudes ??
      bands(own.latitude.to - own.latitude.from, own.latitude.from);
    return { ...other, longitudes, latitudes };
  }
  if (own.type === "torus" && other.type === "torus") {
    if (other.segments !== undefined || other.winds !== undefined) return other;
    return { ...other, segments: torusPlan(own).count };
  }
  if (own.type === "extrusion" && other.type === "extrusion") {
    if (own.course || other.course) return other;
    const outer: readonly IAutoMovieModelOutlinePoint[] = matchOutlineArcs(
      other.outer,
      own.outer,
    );
    const holes: readonly (readonly IAutoMovieModelOutlinePoint[])[] | undefined =
      other.holes && own.holes && other.holes.length === own.holes.length
        ? other.holes.map((hole, i) => matchOutlineArcs(hole, own.holes![i]!))
        : other.holes;
    return { ...other, outer, ...(holes ? { holes } : {}) };
  }
  return other;
}

/**
 * Inherit unstated rounded-edge row counts from `own`'s resolved tube stations
 * so forming rows with different corner radii emit matching station rows while
 * preserving any explicit `round.segments` override.
 */
function matchTubeRounds(
  target: readonly IAutoMovieModelShapeTube.IStation[],
  own: readonly IAutoMovieModelShapeTube.IStation[],
): readonly IAutoMovieModelShapeTube.IStation[] {
  if (target.length !== own.length || target.length < 2) return target;
  if (
    !target.some(({ round }) => round !== undefined && round.segments === undefined)
  )
    return target;
  const orderedOwn: readonly IAutoMovieModelShapeTube.IStation[] = orderTubeStations(
    own,
  );
  const expanded = expandTubeIntervals(orderedOwn);
  const last = expanded.length - 1;
  let index = 0;
  let changed: boolean = false;
  const matched: IAutoMovieModelShapeTube.IStation[] = target.map(
    (
      station: IAutoMovieModelShapeTube.IStation,
      i: number,
    ): IAutoMovieModelShapeTube.IStation => {
      const at = index;
      const ref = orderedOwn[i]!;
      index += ref.ellipse?.intervals ?? 1;
      if (
        station.round === undefined ||
        station.round.segments !== undefined ||
        ref.round === undefined
      )
        return station;
      const count: number | null = ownCornerSegments(expanded, at, last);
      if (count === null) return station;
      changed = true;
      return { ...station, round: { ...station.round, segments: count } };
    },
  );
  return changed ? matched : target;
}

function orderTubeStations(
  stations: readonly IAutoMovieModelShapeTube.IStation[],
): readonly IAutoMovieModelShapeTube.IStation[] {
  const sanitized: IAutoMovieModelShapeTube.IStation[] = stations.map(
    (station): IAutoMovieModelShapeTube.IStation => {
      const rawInner: number = station.inner ?? 0;
      if (rawInner < 0 || station.outer < rawInner) {
        const outer: number = Math.max(0, station.outer);
        const inner: number = Math.min(outer, Math.max(0, rawInner));
        return {
          ...station,
          outer,
          ...(station.inner === undefined ? {} : { inner }),
        };
      }
      return station;
    },
  );
  for (let i: number = 1; i < sanitized.length; ++i) {
    if (sanitized[i - 1]!.y >= sanitized[i]!.y)
      return [...sanitized].sort((a, b) => a.y - b.y);
  }
  return sanitized;
}

function ownCornerSegments(
  stations: readonly IAutoMovieModelShapeTube.IStation[],
  i: number,
  last: number,
): number | null {
  const station: IAutoMovieModelShapeTube.IStation = stations[i]!;
  const round = station.round;
  if (!round || round.radius <= 0) return null;
  if (round.segments !== undefined) return round.segments;
  const at: IAutoMovieVector2 = { x: station.outer, y: station.y };
  const prev: IAutoMovieVector2 =
    i === 0
      ? { x: station.inner ?? 0, y: station.y }
      : { x: stations[i - 1]!.outer, y: stations[i - 1]!.y };
  const next: IAutoMovieVector2 =
    i === last
      ? { x: station.inner ?? 0, y: station.y }
      : { x: stations[i + 1]!.outer, y: stations[i + 1]!.y };
  const backLen: number = hypotBinary64(prev.x - at.x, prev.y - at.y);
  const onLen: number = hypotBinary64(next.x - at.x, next.y - at.y);
  if (backLen <= 0 || onLen <= 0) return null;
  const bx: number = (prev.x - at.x) / backLen;
  const by: number = (prev.y - at.y) / backLen;
  const ox: number = (next.x - at.x) / onLen;
  const oy: number = (next.y - at.y) / onLen;
  const sine: number = Math.abs(bx * oy - by * ox);
  const cosine: number = bx * ox + by * oy;
  if (sine <= 0) return null;
  const turn: number = atan2Binary64(sine, -cosine);
  return roundSegments(round.radius, turn * (180 / Math.PI));
}

function matchOutlineArcs(
  target: readonly IAutoMovieModelOutlinePoint[],
  own: readonly IAutoMovieModelOutlinePoint[],
): readonly IAutoMovieModelOutlinePoint[] {
  if (target.length !== own.length) return target;
  let changed: boolean = false;
  let ways: readonly (readonly IAutoMovieVector2[])[] | undefined;
  const matched: IAutoMovieModelOutlinePoint[] = target.map(
    (
      item: IAutoMovieModelOutlinePoint,
      i: number,
    ): IAutoMovieModelOutlinePoint => {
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
      if ("bow" in item && item.segments === undefined && "bow" in reference) {
        changed = true;
        ways ??= outlineWays(own);
        return { ...item, segments: ways[i]!.length + 1 };
      }
      return item;
    },
  );
  return changed ? matched : target;
}
