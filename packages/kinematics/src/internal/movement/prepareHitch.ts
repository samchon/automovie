import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionMovementHitch as Hitch,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/**
 * Polygonal halter hitch in the ring frame, following Ashley #1804 as
 * declared by AutoMovieMotionEquine.tie. Each lane is one rope diameter.
 * The two standing strands occupy X lanes 0 and 1. Lanes 2 and 4 leave
 * lane 3 through the folded bight for the optional locking pass.
 */
export function prepareHitch(
  { release, between, radius, length }: Pick<Hitch, "release" | "between" | "radius" | "length">,
  passes: readonly Hitch.IPass[],
  fixed?: readonly [Vector, Frame],
): ((from: Vector, to: Frame, time: number) => Vector[] | null) | null {
  const d: number = radius * 2;
  if (
    !(between > 0 &&
    between < length &&
    (passes.length === 4 ||
    passes.length === 5))
  )
    return null;
  const route: Vector[][] = [];
  const lengths: number[] = [];
  let previous: Vector = { x: 0, y: 0, z: 0 };
  let total: number = between;
  function point(x: number, y: number, z: number): Vector {
    return { x: x * d, y: y * d, z: z * d };
  }
  for (const [i, pass] of passes.entries()) {
    if (!(Number.isFinite(pass.start) && Number.isFinite(pass.end - pass.start) && pass.end > pass.start &&
        (i === 0 || pass.start >= passes[i - 1]!.end))) return null;
    if (pass.carry !== (i === 3 ? "bight" : "end") ||
        pass.past !== ["anchor", "strands", "strands", "loop", "bight"][i] ||
        pass.way !== ["through", "across", "behind", "through", "through"][i]) return null;
    // The turn surrounds both strands in the XZ plane. Thread the fold
    // through it along +Y, then cross that fold along -Z.
    const path: Vector[] = i === 0
      ? [point(0, 1, 0), point(1, 1, 0), point(1, -3, 0)]
      : i === 1
        ? [point(1, -3, 1), point(-1, -3, 1)]
        : i === 2
          ? [
              point(-1, -3, -1),
              point(5, -3, -1),
              point(5, -3, 1),
              point(5, -4, 1),
              point(2, -4, 1),
            ]
          : i === 3
            ? [
                point(2, -4, 0),
                point(2, -1, 0),
                point(4, -1, 0),
                point(4, -4, 0),
              ]
            : [
                point(4, -4, 2),
                point(3, -4, 2),
                point(3, -2, 2),
                point(3, -2, -2),
              ];
    route.push(path);
    for (const next of path) {
      total += V.distance(previous, next);
      previous = next;
    }
    lengths.push(total);
  }
  if (!(total <= length) || (release && !(release.start >= passes.at(-1)!.end &&
      release.end > release.start && Number.isFinite(release.end - release.start)))) return null;
  const jerk = Sampling.prepareMinimumJerk();
  function share(time: number, span: Hitch.IRelease): number {
    return time <= span.start
      ? 0
      : time >= span.end
        ? 1
        : jerk.share((time - span.start) / (span.end - span.start));
  }
  function placed(from: Vector, to: Frame): Vector[] | null {
    const delta: Vector = V.subtract(to.position, from);
    const span: number = V.length(delta);
    if (!(span <= between)) return null;
    // Equal legs give a sag by Pythagoras. For coincident ends fold
    // the slack into a closed diamond instead of doubling back on itself.
    const path: Vector[] = [];
    if (span === 0) {
      const half: number = between / 4 / Math.SQRT2;
      path.push(
        V.add(from, { x: -half, y: -half, z: 0 }),
        V.add(from, { x: 0, y: -2 * half, z: 0 }),
        V.add(from, { x: half, y: -half, z: 0 }),
      );
    } else if (span < between) {
      const side: Vector = { x: delta.z, y: 0, z: -delta.x };
      const normal = V.length(side) === 0
        ? { x: 1, y: 0, z: 0 }
        : V.normalize(V.cross(V.normalize(side), delta));
      const sag: number = between / 2 *
        Math.sqrt((1 - span / between) * (1 + span / between));
      path.push(V.addScaled(V.addScaled(from, delta, 0.5), normal, sag));
    }
    path.push(to.position);
    const place = Rigid.preparePoint(to);
    for (const pass of route) for (const p of pass) path.push(place(p));
    return path;
  }
  const constant = fixed && placed(...fixed);
  if (constant === null) return null;
  return (from: Vector, to: Frame, time: number): Vector[] | null => {
    const pulled: number = release ? share(time, release) : 0;
    let fed: number = 0;
    for (const [i, pass] of passes.entries()) {
      if (time <= pass.start) break;
      fed += (lengths[i]! - fed) * share(time, pass);
    }
    fed *= 1 - pulled;
    const points: Vector[] = [from];
    if (fed <= 0) return points;
    const path = constant ?? placed(from, to);
    if (!path) return null;
    let last: Vector = from;
    for (const p of path) {
      const distance: number = V.distance(last, p);
      if (!(distance > 0 && Number.isFinite(distance))) return null;
      if (fed < distance) {
        if (fed > 0)
          points.push(V.addScaled(last, V.subtract(p, last), fed / distance));
        break;
      }
      points.push(p);
      fed -= distance;
      last = p;
    }
    return points;
  };
}
