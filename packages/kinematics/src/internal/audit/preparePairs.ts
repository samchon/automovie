import { AutoMovieGeometryPhysics as Geometry } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import { AutoMoviePhysicsCompositionContact as Contact } from "@automovie/physics";

import type { IBodyGeometry } from "../performance/IBodyGeometry";

export function preparePairs(
  first: IBodyGeometry,
  second: IBodyGeometry | null,
  selected?: ReadonlySet<string>,
  rigidSelection = false,
) {
  const left = carriers(first);
  const segments = second ? carriers(second) : left;
  const excluded = new Map<string, Set<string>>();
  const active = new Set<string>();
  if (!second) {
    // MuJoCo da8449a1 src/engine/engine_collision_driver.c:546-553,
    // test/engine/engine_collision_driver_test.cc:219-236 (parent filtering).
    for (const { bone } of left) {
      excluded.set(bone, new Set([bone]));
      if (!selected || selected.has(bone)) active.add(bone);
    }
    function exclude(a: string, b: string) {
      if (!excluded.has(a) || !excluded.has(b)) return;
      excluded.get(a)!.add(b);
      excluded.get(b)!.add(a);
    }
    for (const { parent, child } of first.joints) exclude(parent, child);
    for (const { a, b } of first.collisionExclusions ?? []) exclude(a, b);
  }
  // Count eligible neighbours without materializing the quadratic complement.
  function needed(bone: string) {
    if (second) return left.length > 0 && segments.length > 0;
    const skip = excluded.get(bone)!;
    if (active.has(bone)) return skip.size < left.length;
    let count = active.size;
    for (const other of skip) if (active.has(other)) --count;
    return count > 0;
  }
  const places: { bone: string; solid: Solid; other: boolean; segment: number }[] = [];
  function append(body: typeof left, other: boolean) {
    for (const [segment, carrier] of body.entries()) if (needed(carrier.bone))
      for (const solid of carrier.solids)
        places.push({ bone: carrier.bone, solid, other, segment });
  }
  append(left, false);
  if (second) append(segments, true);
  const count = places.length;
  const segmentsOf = new Int32Array(count);
  for (let i = 0; i < count; ++i) segmentsOf[i] = places[i]!.segment;
  const eligible = new Uint8Array(count * count);
  for (let i = 0; i < count; ++i) {
    const a = places[i]!;
    if (a.other) continue;
    const row = i * count;
    const activeA = !second && active.has(a.bone);
    const skipA = !second ? excluded.get(a.bone)! : undefined;
    for (let j = 0; j < count; ++j) {
      const b = places[j]!;
      if (b.other === !!second && (second ||
          ((rigidSelection ? activeA !== active.has(b.bone) : activeA || active.has(b.bone)) &&
            !skipA!.has(b.bone))))
        eligible[row + j] = 1;
    }
  }
  const sweep = Contact.prepareSweep(count);
  const boxes = new Float64Array(6 * count);
  const distances = new Map<number, ReturnType<typeof Geometry.preparePhysicalShapePairDistance>>();
  const candidates: number[] = [];
  const posed: Frame[] = new Array<Frame>(count);
  return (one: ReadonlyMap<string, Frame>, other: ReadonlyMap<string, Frame> = one,
    overlap?: (key: number, a: string, b: string, depth: number,
      distance: ReturnType<typeof Geometry.preparePhysicalShapePairDistance>,
      first: Solid["shape"], second: Solid["shape"]) => void) => {
    let depth = 0;
    let where = "";
    let offset = 0;
    for (let i = 0; i < count; ++i) {
      const place = places[i]!;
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
      const key = i * count + j;
      if (eligible[key]) candidates.push(key);
    });
    // Restore the authored segment order before reducing equally deep pairs.
    if (candidates.length > 1) {
      candidates.sort((x, y) => {
        const i = (x / count) | 0, j = (y / count) | 0;
        return segmentsOf[i]! - segmentsOf[j]! ||
          segmentsOf[x - i * count]! - segmentsOf[y - j * count]! || x - y;
      });
    }
    for (let k = 0; k < candidates.length; ++k) {
      const key = candidates[k]!;
      const i = (key / count) | 0, j = key - i * count;
      const a = places[i]!, b = places[j]!;
      let distance = distances.get(key);
      if (!distance) {
        distance =
          Geometry.preparePhysicalShapePairDistance(a.solid.shape, b.solid.shape);
        distances.set(key, distance);
      }
      const gap = distance(posed[i]!, posed[j]!, overlap ? 0 : -depth);
      if (!(Math.abs(gap) <= Number.MAX_VALUE)) return null;
      if (gap < 0)
        overlap?.(key, a.bone, b.bone, -gap, distance, a.solid.shape, b.solid.shape);
      if (-gap > depth) {
        depth = -gap;
        where = a.bone + "/" + b.bone;
      }
    }
    return { depth, where };
  };
}

function carriers(body: IBodyGeometry) {
  return body.segments.filter(({ shapes }) => shapes.length).map(
    ({ bone, shapes }) => ({
      bone,
      solids: shapes.map((shape) => ({
        shape,
        bounds: Geometry.preparePhysicalShapeBounds(shape),
      })),
    }),
  );
}

type Solid = ReturnType<typeof carriers>[number]["solids"][number];
