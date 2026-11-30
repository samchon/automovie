import type { IAutoMovieProjectSoftCordSelfContact } from "@automovie/interface";

/*
 * Project detected nonadjacent cord-segment penetrations along the line between
 * their closest points, with Coulomb friction, in place on predicted positions.
 * One ordered pass does not certify separation of every pair.
 *
 * A cord is a one-wide lattice, its particles in index order along it and
 * segment s joining particles s and s + 1. Each segment is a capsule of the
 * domain's `thickness` (its radius). For two segments, the closest points p =
 * a0 + s (a1 - a0) and q = b0 + t (b1 - b0) come from the clamped
 * segment-segment solution of Ericson ("Real-Time Collision Detection", 2005,
 * section 5.1.9). The non-penetration constraint C = |p - q| - 2r (r the
 * radius) has gradients (1 - s) n and s n on a0 and a1 and -(1 - t) n and -t n
 * on b0 and b1, n the unit direction from q to p; an active one (C < 0) is
 * projected as a position-based constraint with those gradients and the
 * particles' inverse masses (Müller, Heidelberger, Hennix and Ratcliff 2007,
 * "Position based dynamics", section 3.3).
 *
 * Friction is the position-based Coulomb model of Macklin, Müller, Chentanez
 * and Kim 2014 ("Unified particle physics for real-time applications", ACM TOG
 * 33(4):153, section 6.1), with one coefficient for sticking and sliding: the
 * relative tangential displacement of the two closest points over the step is
 * removed entirely while it is under mu times the penetration depth, and
 * shortened by mu times the depth above it, distributed over the four particles
 * as the normal correction is.
 *
 * Candidate pairs come from a uniform grid whose cell is the longest segment
 * plus two radii, so two segments within two radii of each other have midpoints
 * in neighbouring cells; segments are visited in index order and each one's
 * candidates in ascending order, so the result is deterministic. The grid
 * describes positions at the start of this call and is not rebuilt after each
 * projection. Closest-point coincidence has no separating direction and is
 * skipped. The declared `dt * referenceSpeed <= thickness` admission bound does
 * not clamp actual particle speed; this discrete projection is not continuous
 * collision detection and cannot rule out tunnelling.
 * Parameter props: The cord's particles, its previous and predicted positions,
 * inverse masses and contact.
 * Returns: How many pairs were in contact.
 */
export function projectSoftCordSelfContact(
  props: IAutoMovieProjectSoftCordSelfContact.IProps,
): number {
  // The pair projection reads the positions and the inverse masses from
  // `props`; the grid needs only the predicted positions.
  const { count, predicted }: typeof props = props;
  const segments: number = count - 1;
  if (segments < 3) return 0;
  const reach: number = 2 * props.radius;

  // The grid: a cell the longest segment plus two radii wide.
  let longest: number = 0;
  for (let s: number = 0; s < segments; ++s)
    longest = Math.max(longest, distance(predicted, s, s + 1));
  const cell: number = longest + reach;
  function index(s: number, axis: number): number {
    return Math.floor(
      (predicted[s * 3 + axis] + predicted[(s + 1) * 3 + axis]) / 2 / cell,
    );
  }
  // Numeric coordinate keys, as in Godot 7c97c2977's Vector3i-keyed probe
  // grid (`LightmapGI::_gen_new_positions_from_octree`, MIT). Three maps keep
  // the full coordinates without a string allocation or a packed-key limit.
  const grid: Map<number, Map<number, Map<number, number[]>>> = new Map();
  for (let s: number = 0; s < segments; ++s) {
    const x: number = index(s, 0);
    const y: number = index(s, 1);
    const z: number = index(s, 2);
    let plane: Map<number, Map<number, number[]>> | undefined = grid.get(x);
    if (plane === undefined) grid.set(x, (plane = new Map()));
    let row: Map<number, number[]> | undefined = plane.get(y);
    if (row === undefined) plane.set(y, (row = new Map()));
    const list: number[] | undefined = row.get(z);
    if (list === undefined) row.set(z, [s]);
    else list.push(s);
  }

  let contacts: number = 0;
  const candidates: number[] = [];
  for (let a: number = 0; a < segments; ++a) {
    candidates.length = 0;
    const cx: number = index(a, 0);
    const cy: number = index(a, 1);
    const cz: number = index(a, 2);
    for (let x: number = -1; x <= 1; ++x) {
      const plane: Map<number, Map<number, number[]>> | undefined = grid.get(
        cx + x,
      );
      if (plane === undefined) continue;
      for (let y: number = -1; y <= 1; ++y) {
        const row: Map<number, number[]> | undefined = plane.get(cy + y);
        if (row === undefined) continue;
        for (let z: number = -1; z <= 1; ++z) {
          const bucket: number[] | undefined = row.get(cz + z);
          if (bucket === undefined) continue;
          for (const b of bucket) if (b >= a + 2) candidates.push(b);
        }
      }
    }
    candidates.sort((l: number, r: number): number => l - r);
    for (const b of candidates) if (separate(props, a, b, reach)) ++contacts;
  }
  return contacts;
}

/*
 * The buffers and coefficient one pair's projection reads.
 */
interface IPair {
  position: Float64Array<ArrayBufferLike>;
  predicted: Float64Array<ArrayBufferLike>;
  inverseMass: Float64Array<ArrayBufferLike>;
  friction: number;
}

/*
 * Project one pair of segments apart and apply friction between them, returning
 * whether they were in contact.
 */
function separate(props: IPair, a: number, b: number, reach: number): boolean {
  const { predicted, position, inverseMass }: typeof props = props;
  const [s, t]: [number, number] = closest(predicted, a, b);
  function point(
    buffer: Float64Array<ArrayBufferLike>,
    first: number,
    share: number,
    axis: number,
  ): number {
    return (
      buffer[first * 3 + axis] * (1 - share) +
      buffer[(first + 1) * 3 + axis] * share
    );
  }
  const dx: number = point(predicted, a, s, 0) - point(predicted, b, t, 0);
  const dy: number = point(predicted, a, s, 1) - point(predicted, b, t, 1);
  const dz: number = point(predicted, a, s, 2) - point(predicted, b, t, 2);
  const length: number = Math.hypot(dx, dy, dz);
  if (length >= reach || length === 0) return false;
  const n: number[] = [dx / length, dy / length, dz / length];

  // The four particles with their gradient weights along n.
  const ids: readonly number[] = [a, a + 1, b, b + 1];
  const weights: readonly number[] = [1 - s, s, -(1 - t), -t];
  const denominator: number = ids.reduce(
    (sum: number, id: number, i: number): number =>
      sum + inverseMass[id] * weights[i]! * weights[i]!,
    0,
  );
  if (denominator === 0) return true;
  const depth: number = reach - length;
  const normal: number = depth / denominator;
  ids.forEach((id: number, i: number): void => {
    for (let axis: number = 0; axis < 3; ++axis)
      predicted[id * 3 + axis] +=
        inverseMass[id] * weights[i]! * normal * n[axis]!;
  });

  // Coulomb friction on the closest points' relative tangential travel.
  const travel: number[] = [0, 1, 2].map(
    (axis: number): number =>
      point(predicted, a, s, axis) -
      point(position, a, s, axis) -
      (point(predicted, b, t, axis) - point(position, b, t, axis)),
  );
  const along: number =
    travel[0]! * n[0]! + travel[1]! * n[1]! + travel[2]! * n[2]!;
  const tangent: number[] = travel.map(
    (v: number, axis: number): number => v - along * n[axis]!,
  );
  const slide: number = Math.hypot(tangent[0]!, tangent[1]!, tangent[2]!);
  if (slide === 0) return true;
  const keep: number =
    slide < props.friction * depth
      ? 1
      : Math.min((props.friction * depth) / slide, 1);
  ids.forEach((id: number, i: number): void => {
    for (let axis: number = 0; axis < 3; ++axis)
      predicted[id * 3 + axis] -=
        (inverseMass[id] * weights[i]! * keep * tangent[axis]!) / denominator;
  });
  return true;
}

/*
 * The shares along two segments of their closest points, each in [0, 1]
 * (Ericson 2005, section 5.1.9, `ClosestPtSegmentSegment`).
 */
function closest(
  x: Float64Array<ArrayBufferLike>,
  a: number,
  b: number,
): [number, number] {
  // FCL ae86ecde7880 (`closestPtSegmentSegment`, BSD-3-Clause) forms three
  // fixed-size vectors. Read their components from the packed particle buffer.
  const fromA: number = a * 3;
  const fromB: number = b * 3;
  const ax: number = x[fromA + 3] - x[fromA];
  const ay: number = x[fromA + 4] - x[fromA + 1];
  const az: number = x[fromA + 5] - x[fromA + 2];
  const bx: number = x[fromB + 3] - x[fromB];
  const by: number = x[fromB + 4] - x[fromB + 1];
  const bz: number = x[fromB + 5] - x[fromB + 2];
  const rx: number = x[fromA] - x[fromB];
  const ry: number = x[fromA + 1] - x[fromB + 1];
  const rz: number = x[fromA + 2] - x[fromB + 2];
  const aa: number = ax * ax + ay * ay + az * az;
  const ee: number = bx * bx + by * by + bz * bz;
  const f: number = bx * rx + by * ry + bz * rz;
  function clamp(v: number): number {
    return Math.max(0, Math.min(1, v));
  }
  if (aa === 0 && ee === 0) return [0, 0];
  if (aa === 0) return [0, clamp(f / ee)];
  const c: number = ax * rx + ay * ry + az * rz;
  if (ee === 0) return [clamp(-c / aa), 0];
  const bb: number = ax * bx + ay * by + az * bz;
  const denom: number = aa * ee - bb * bb;
  let s: number = denom !== 0 ? clamp((bb * f - c * ee) / denom) : 0;
  let t: number = (bb * s + f) / ee;
  if (t < 0) {
    t = 0;
    s = clamp(-c / aa);
  } else if (t > 1) {
    t = 1;
    s = clamp((bb - c) / aa);
  }
  return [s, t];
}

/*
 * The distance between two particles of a buffer.
 */
function distance(
  x: Float64Array<ArrayBufferLike>,
  i: number,
  k: number,
): number {
  return Math.hypot(
    x[i * 3] - x[k * 3],
    x[i * 3 + 1] - x[k * 3 + 1],
    x[i * 3 + 2] - x[k * 3 + 2],
  );
}
