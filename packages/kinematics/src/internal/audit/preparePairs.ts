import { AutoMovieGeometryPhysics as Geometry } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalProfile as Profile,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

export function preparePairs(
  first: Profile,
  second: Profile | null,
  selected?: ReadonlySet<string>,
) {
  const pairs = [];
  const segments = second?.segments ?? first.segments;
  for (const [i, a] of first.segments.entries()) {
    for (let j = second ? 0 : i + 1; j < segments.length; j++) {
      const b = segments[j]!;
      if (!second) {
        if (selected && !selected.has(a.bone) && !selected.has(b.bone)) continue;
        if (first.joints.some(({ parent, child }) =>
          (parent === a.bone && child === b.bone) || (child === a.bone && parent === b.bone))) continue;
        if (first.collisionExclusions?.some((p) =>
          (p.a === a.bone && p.b === b.bone) || (p.b === a.bone && p.a === b.bone))) continue;
      }
      for (const x of a.shapes) for (const y of b.shapes)
        pairs.push({ a: a.bone, b: b.bone, distance: Geometry.preparePhysicalShapePairDistance(x, y) });
    }
  }
  return (one: ReadonlyMap<string, Frame>, other: ReadonlyMap<string, Frame> = one) => {
    let depth = 0;
    let where = "";
    for (const pair of pairs) {
      const a = one.get(pair.a);
      const b = other.get(pair.b);
      if (!a || !b) return null;
      const gap = pair.distance(a, b, -depth);
      if (!(Math.abs(gap) <= Number.MAX_VALUE)) return null;
      if (-gap > depth) {
        depth = -gap;
        where = pair.a + "/" + pair.b;
      }
    }
    return { depth, where };
  };
}
