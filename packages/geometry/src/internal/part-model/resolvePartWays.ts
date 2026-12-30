import type {
  IAutoMovieEnvironmentTrack,
  IAutoMoviePartSpace,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import type { ICarrierCourse } from "../environment-runtime/ICarrierCourse";
import { carrierCourse } from "../environment-runtime/carrierCourse";
import { carrierPairOutlines } from "../environment-runtime/carrierPairOutlines";
import { carrierRun } from "../environment-runtime/carrierRun";
import { environmentFrame } from "../environment-runtime/environmentFrame";
import { environmentSolid } from "../environment-runtime/environmentSolid";
import { weldDistance } from "../mesh-topology/weldDistance";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { compose } from "../rigid-transforms/transform/compose";
import { distance, length } from "../vectors/vector3";
import type { ILaidPartSpace } from "./ILaidPartSpace";

type Way = IAutoMovieGeometryPartSpaceCompiled.IWay;
type Fault = ILaidPartSpace.IFault;

/** Lay the local sections once. A placed car or platform keeps its own model and anchors. */
export function resolvePartWays(
  space: IAutoMoviePartSpace,
  frames: ReadonlyMap<string, IAutoMovieTransform>,
  siteFrames?: ReadonlyMap<string, IAutoMovieTransform>,
  prepared?: ReadonlyMap<string, ICarrierCourse | null>,
): { ways: Way[]; faults: Fault[] } {
  const faults: Fault[] = [];
  const ways: Way[] = [];
  const routes = new Map<string, {
    source: IAutoMoviePartSpace.IWay;
    index: number;
    course: ICarrierCourse;
    cars: Map<string, number>;
  }>();
  const tell = (kind: Fault["kind"], segments: Fault["segments"], reason: string, value: Fault["value"]): void => {
    faults.push({ kind, segments, reason, value });
  };
  const boundWays = (space.ways ?? []) as readonly IAutoMoviePartSpace.IWay[];
  for (const [index, source] of boundWays.entries()) {
    const { id } = source;
    if (!id.trim() || routes.has(id) || frames.has(id)) {
      tell(id.trim() ? "duplicate" : "range", ["ways", index, "id"], "Expected a unique way name.", id);
      continue;
    }
    const course = prepared?.has(id) ? prepared.get(id) : carrierCourse(source);
    // Course length must be positive and bounded when finite.
    if (course && (course.length === null || (course.length > 0 && course.length < Infinity))) {
      // Valid course.
    } else {
      tell("range", ["ways", index, "way"], "Expected a way of positive length.", id);
      continue;
    }
    routes.set(id, { index, source, course, cars: new Map() });
  }
  const platforms = new Set<string>();
  for (const [i, { name, along: rawAlong }] of space.places.entries()) {
    const along = rawAlong as { readonly way: string; readonly rest: number; readonly site?: string } | undefined;
    const frame = frames.get(name);
    if (!frame) continue;
    if (!along) {
      platforms.add(name);
      continue;
    }
    const route = routes.get(along.way);
    const where = ["places", i, "along"];
    if (!route) {
      tell("reference", [...where, "way"], "No such way in this space.", along.way);
      continue;
    }
    const { rest } = along;
    if (!onWay(route.course, rest)) {
      tell("range", [...where, "rest"], "Rest is outside the way.", rest);
      continue;
    }
    const siteFrame = siteFrames?.get(name);
    const posed = siteFrame ? compose(frame, siteFrame) : frame;
    if (!agrees(posed, route.course.car(rest), rest)) {
      tell("conflict", [...where, "rest"], "The placed frame and the car at rest disagree.", rest);
      continue;
    }
    route.cars.set(name, rest);
  }
  for (const [id, { index, source, course, cars }] of routes) {
    const stops = new Map<string, number>();
    for (const [j, stop] of (source.stops ?? []).entries()) {
      const where = ["ways", index, "stops", j];
      if (!stop.id.trim() || stops.has(stop.id))
        tell(stop.id.trim() ? "duplicate" : "range", [...where, "id"], "Expected a unique stop name.", stop.id);
      else if (!onWay(course, stop.at))
        tell("range", [...where, "at"], "This stop is outside the way.", stop.at);
      else if (!platforms.has(stop.place))
        tell("reference", [...where, "place"], "A stop needs an independent waiting platform.", stop.place);
      else stops.set(stop.id, stop.at);
    }
    let min = 0;
    let max = course.length ?? 0;
    if ("direction" in source.way) {
      const { before = 0, after = 0 } = source.way;
      // Summing before and after extensions can overflow binary64.
      if (before >= 0 && after >= 0 && before + after < Infinity) {
        // Bounded extensions.
      } else {
        tell("range", ["ways", index, "way"], "Expected finite, non-negative extensions.", id);
        continue;
      }
      if (stops.size || cars.size) {
        min = Infinity;
        max = -Infinity;
        for (const group of [cars, stops]) for (const at of group.values()) {
          min = Math.min(min, at);
          max = Math.max(max, at);
        }
      }
      min -= before;
      max += after;
      if (min === max) max = min + 1;
      // Subtracting min from max can overflow binary64.
      if (max > min && max - min < Infinity) {
        // Bounded way span.
      } else {
        tell("range", ["ways", index, "way"], "Expected a representable span.", id);
        continue;
      }
    }
    const { path, table, start } = course.lay(min, max);
    const along = (group: Map<string, number>): Record<string, number> =>
      Object.fromEntries(Array.from(group, ([key, at]) => [key, at - start]));
    const sections: Way["sections"][number][] = [];
    const trackSections: IAutoMovieEnvironmentTrack.ISection[] = [];
    const names = new Set<string>();
    for (const [k, section] of (source.sections ?? []).entries()) {
      const where = ["ways", index, "sections", k];
      const { segments, finish, outlines, id: name } = section;
      if (!name.trim() || names.has(name)) {
        tell(name.trim() ? "duplicate" : "range", [...where, "id"], "Expected a unique section name.", name);
        continue;
      }
      names.add(name);
      if (segments !== undefined && !(Number.isSafeInteger(segments) && segments > 0 && segments <= 0xffffffff)) {
        tell("range", [...where, "segments"], "Expected a positive whole count.", segments);
        continue;
      }
      if (section.pair !== undefined && outlines !== undefined) {
        tell("conflict", [...where, "pair"], "A carrier section cannot declare both outlines and pair.", name);
        continue;
      }
      const sourceOutlines = section.pair !== undefined
        ? carrierPairOutlines(section.pair, (key, reason, value) =>
            tell("range", [...where, "pair", key], reason, value),
          )
        : (outlines ?? null);
      if (sourceOutlines === null) {
        if (section.pair === undefined)
          tell("missing", [...where, "outlines"], "A carrier section must declare either outlines or pair.", name);
        continue;
      }
      const forms = sourceOutlines.flatMap((outline, i) => {
        const report = (reason: string): void => tell("range", [...where, "outlines", i], reason, name);
        try {
          return carrierRun(table, outline, 0, table.length, segments, report);
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          report(error.message);
          return [];
        }
      });
      if (forms.length) {
        sections.push({
          source: section, ...environmentSolid(name, finish, forms, environmentFrame()),
        });
        trackSections.push({ id: name, outlines: sourceOutlines });
      }
    }
    ways.push({
      path: [id],
      track: {
        id,
        frame: environmentFrame(),
        path,
        length: table.length,
        rest: along(cars),
        stops: along(stops),
        ...(trackSections.length > 0 ? { sections: trackSections } : {}),
      },
      sections,
    });
  }
  return { ways, faults };
}

function onWay(course: ICarrierCourse, at: number): boolean {
  // Position along an unbounded way must remain representable.
  return Math.abs(at) < Infinity && (course.length === null || (at >= 0 && at <= course.length));
}

/** Compare equivalent quaternion signs in the same local frame, before any placement. */
function agrees(frame: IAutoMovieTransform, pose: IAutoMovieRigidTransform, rest: number): boolean {
  const a = frame.rotation;
  const b = pose.rotation;
  const sign = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -1 : 1;
  return distance(frame.translation, pose.position) <= weldDistance(Math.max(Math.abs(rest), length(pose.position))) &&
    Math.max(Math.abs(a.x - sign * b.x), Math.abs(a.y - sign * b.y),
      Math.abs(a.z - sign * b.z), Math.abs(a.w - sign * b.w)) <= UNIT_TOLERANCE;
}
