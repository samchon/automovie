import { AutoMovieGeometryPhysics as Geometry } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import { AutoMoviePhysicsCompositionContact as Contact } from "@automovie/physics";

import type { IBodyGeometry } from "../performance/IBodyGeometry";

function carriers(body: IBodyGeometry) {
  return body.segments.map(({ bone, shapes }) => ({
    bone, solids: shapes.map((shape) => ({ shape, bounds: Geometry.preparePhysicalShapeBounds(shape) })),
  }));
}

type Solid = ReturnType<typeof carriers>[number]["solids"][number];

export function preparePairs(
  first: IBodyGeometry,
  second: IBodyGeometry | null,
  selected?: ReadonlySet<string>,
) {
  const left = carriers(first);
  const segments = second ? carriers(second) : left;
  const allowed = left.map(() => new Set<number>());
  const needed = new Set<typeof left[number]>();
  for (const [i, a] of left.entries()) {
    for (let j = second ? 0 : i + 1; j < segments.length; j++) {
      const b = segments[j]!;
      if (!second) {
        if (selected && !selected.has(a.bone) && !selected.has(b.bone)) continue;
        // MuJoCo da8449a1 src/engine/engine_collision_driver.c:546-553,
        // test/engine/engine_collision_driver_test.cc:219-236 (parent filtering).
        if (first.joints.some(({ parent, child }) =>
          (parent === a.bone && child === b.bone) || (child === a.bone && parent === b.bone))) continue;
        if (first.collisionExclusions?.some((p) =>
          (p.a === a.bone && p.b === b.bone) || (p.b === a.bone && p.a === b.bone))) continue;
      }
      if (a.solids.length && b.solids.length) {
        allowed[i]!.add(j);
        needed.add(a);
        needed.add(b);
      }
    }
  }
  const places: { bone: string; solid: Solid; other: boolean; segment: number }[] = [];
  function append(body: typeof left, other: boolean) {
    for (const [segment, carrier] of body.entries()) if (needed.has(carrier))
      for (const solid of carrier.solids) places.push({ bone: carrier.bone, solid, other, segment });
  }
  append(left, false);
  if (second) append(segments, true);
  const sweep = Contact.prepareSweep(places.length);
  const boxes = new Float64Array(6 * places.length);
  const distances = new Map<number, ReturnType<typeof Geometry.preparePhysicalShapePairDistance>>();
  const candidates: number[] = [];
  const posed: Frame[] = [];
  return (one: ReadonlyMap<string, Frame>, other: ReadonlyMap<string, Frame> = one) => {
    let depth = 0;
    let where = "";
    let offset = 0;
    for (const [i, place] of places.entries()) {
      const frame = (place.other ? other : one).get(place.bone);
      if (!frame) return null;
      const { min, max } = place.solid.bounds(frame);
      if (!(min.x <= max.x && min.y <= max.y && min.z <= max.z &&
          Math.max(max.x, max.y, max.z, -min.x, -min.y, -min.z) <= Number.MAX_VALUE)) return null;
      posed[i] = frame;
      boxes[offset++] = min.x;
      boxes[offset++] = min.y;
      boxes[offset++] = min.z;
      boxes[offset++] = max.x;
      boxes[offset++] = max.y;
      boxes[offset++] = max.z;
    }
    candidates.length = 0;
    sweep(boxes, (i, j) => {
      const a = places[i]!, b = places[j]!;
      if (!a.other && b.other === !!second && allowed[a.segment]!.has(b.segment))
        candidates.push(i * places.length + j);
    });
    // Restore the authored segment order before reducing equally deep pairs.
    candidates.sort((x, y) => {
      const i = Math.floor(x / places.length), j = Math.floor(y / places.length);
      return places[i]!.segment - places[j]!.segment ||
        places[x % places.length]!.segment - places[y % places.length]!.segment || x - y;
    });
    for (const key of candidates) {
      const i = Math.floor(key / places.length), j = key % places.length;
      const a = places[i]!, b = places[j]!;
      let distance = distances.get(key);
      if (!distance) {
        distance = Geometry.preparePhysicalShapePairDistance(a.solid.shape, b.solid.shape);
        distances.set(key, distance);
      }
      const gap = distance(posed[i]!, posed[j]!, -depth);
      if (!(Math.abs(gap) <= Number.MAX_VALUE)) return null;
      if (-gap > depth) {
        depth = -gap;
        where = a.bone + "/" + b.bone;
      }
    }
    return { depth, where };
  };
}
