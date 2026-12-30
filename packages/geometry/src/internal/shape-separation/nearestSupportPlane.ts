type Point = readonly [bigint, bigint, bigint];

/** A plane that touches a convex set from outside. */
interface ISupportPlane {
  /** Outward normal of any length. */
  readonly normal: Point;
  /** Greatest product of the normal with a point of the set. */
  readonly height: bigint;
}

/** One triangle of the polytope inside the set, counter-clockwise from outside. */
interface IFace extends ISupportPlane {
  readonly corners: readonly [number, number, number];
  readonly square: bigint;
}

/**
 * Find the plane nearest the origin that supports a convex polytope around it.
 *
 * Grow a polytope inside the set as in the expanding polytope algorithm (EPA), with
 * integers instead of rounding. The nearest face of the inner polytope bounds the
 * answer from below. It is the answer once no point of the set lies beyond it.
 * Only the neighbourhood of the nearest face gains corners, so a contact on one
 * side never reads the faces and edge pairs of the others.
 *
 * Each round adds a new corner of a finite set, which ends the search.
 *
 * @param support Point of the set furthest along an axis. The set must contain the origin.
 * @returns The nearest plane, or `undefined` for a set without volume.
 */
export function nearestSupportPlane(support: (axis: Point) => Point): ISupportPlane | undefined {
  const points: Point[] = [];
  let faces: IFace[] = [];
  if (!enclose()) return undefined;
  while (true) {
    let nearest = faces[0]!;
    for (const face of faces)
      if (signedSquare(face) * nearest.square < signedSquare(nearest) * face.square) nearest = face;
    const next = support(nearest.normal);
    if (dot(next, nearest.normal) === nearest.height) return nearest;
    // Replace a face in the plane of the new corner as well. No remaining
    // plane then holds that corner, so every new triangle has an area.
    const kept: IFace[] = [];
    const open = new Set<number>();
    const seen: IFace[] = [];
    for (const face of faces)
      if (dot(next, face.normal) < face.height) kept.push(face);
      else {
        seen.push(face);
        for (let i = 0; i < 3; ++i) open.add(edge(face.corners[i]!, face.corners[(i + 1) % 3]!));
      }
    const added = points.push(next) - 1;
    for (const { corners } of seen)
      for (let i = 0; i < 3; ++i) {
        const from = corners[i]!, to = corners[(i + 1) % 3]!;
        if (!open.has(edge(to, from))) kept.push(plane(from, to, added));
      }
    faces = kept;
  }

  /** Start from four corners which span a volume, wherever the origin lies. */
  function enclose(): boolean {
    const first = support(AXES[0]!);
    const second = apart(AXES, (point) => point.some((value, k) => value !== first[k]));
    if (!second) return false;
    const along = subtract(second, first);
    // Two of these span the plane across the line.
    const third = apart(AXES.map((axis) => cross(along, axis)), (point) =>
      cross(along, subtract(point, first)).some((value) => value !== 0n));
    if (!third) return false;
    const normal = cross(along, subtract(third, first));
    const level = dot(first, normal);
    const fourth = apart([normal], (point) => dot(point, normal) !== level);
    if (!fourth) return false;
    points.push(first, second, third, fourth);
    const above = dot(fourth, normal) > level;
    for (const [a, b, c] of [[0, 1, 2], [0, 3, 1], [1, 3, 2], [2, 3, 0]] as const)
      faces.push(above ? plane(a, c, b) : plane(a, b, c));
    return true;
  }

  /** The first support to either side of the axes that answers a test. */
  function apart(axes: readonly Point[], test: (point: Point) => boolean): Point | undefined {
    for (const [x, y, z] of axes)
      for (const axis of [[x, y, z], [-x, -y, -z]] as const) {
        const point = support(axis);
        if (test(point)) return point;
      }
    return undefined;
  }

  function plane(a: number, b: number, c: number): IFace {
    const origin = points[a]!;
    const normal = cross(subtract(points[b]!, origin), subtract(points[c]!, origin));
    return { corners: [a, b, c], normal, height: dot(origin, normal), square: dot(normal, normal) };
  }
}

const AXES: readonly Point[] = [[1n, 0n, 0n], [0n, 1n, 0n], [0n, 0n, 1n]];

/** Square of the height with its sign, which orders the planes on either side of the origin. */
function signedSquare({ height }: IFace): bigint {
  return height < 0n ? -height * height : height * height;
}

/** Number a directed edge. A polytope never reaches 2^26 corners. */
function edge(from: number, to: number): number {
  return from * 0x4000000 + to;
}

function subtract(a: Point, b: Point): Point {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot(a: Point, b: Point): bigint {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Point, b: Point): Point {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
