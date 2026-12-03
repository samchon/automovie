import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

export namespace solveHullSegment {
  /*
   * The unit parameter of the point of a segment nearest a convex hull, or
   * deepest inside it, in the hull's own frame.
   *
   * Apart, the nearest pair of a hull and a segment is the point of their
   * Minkowski difference nearest the origin, which the Gilbert-Johnson-Keerthi
   * iteration finds exactly for two polytopes: each step adds the difference's
   * support point against the current nearest point and keeps the face of the
   * simplex nearest the origin (Ericson's region tests), and the segment
   * parameter is the barycentric mix of the simplex's segment ends. Once the
   * difference reaches within the hull's tolerance of the origin, the segment
   * meets the hull, and its deepest point minimises the greatest face plane
   * distance along it: a convex piecewise linear function of the parameter, whose
   * least value the walk along its upper envelope reaches exactly. A segment that
   * only grazes the hull within the tolerance takes the iteration's parameter:
   * that of its nearest point, or of the origin's barycentric mix when a
   * tetrahedron of the difference holds the origin.
   * Parameter hull: The hull, built once with its shape, spanning a volume.
   * Returns: The parameter in [0, 1] of a segment from `a`, at parameter 0, to
   * `b`, at parameter 1, in the same frame. A read throws when the points span no
   * volume.
   */
  export function prepareSolveHullSegment(
    hull: IAutoMoviePhysicalHullFaces.IHull,
  ): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number {
    if (!hull.faces.length)
      return () => {
        throw new Error("A hull must span a volume");
      };
    const vertices: readonly IAutoMovieVector3[] = hull.vertices;
    const centre: IAutoMovieVector3 = hull.centre;
    const limit: number = 2 * vertices.length + 1;
    const tolerance: number = hull.tolerance;
    const toleranceSquared: number = tolerance * tolerance;
    const deepest: ReturnType<typeof solveHullSegment.prepareDeepestSegment> =
      solveHullSegment.prepareDeepestSegment(hull.faces);
    return (a, b) => {
      const work: IHullSegmentWorkspace = hullSegmentWorkspace();
      function support(d: IAutoMovieVector3, out: IVertex): void {
        let vertex: number = 0;
        let most: number = -Infinity;
        for (let i: number = 0; i < vertices.length; ++i) {
          const p: IAutoMovieVector3 = vertices[i]!;
          const along: number = p.x * d.x + p.y * d.y + p.z * d.z;
          if (along > most) {
            most = along;
            vertex = i;
          }
        }
        out.vertex = vertex;
        out.end = dot(d, a) <= dot(d, b) ? 0 : 1;
        const point: IAutoMovieVector3 = vertices[vertex]!;
        const end: IAutoMovieVector3 = out.end === 0 ? a : b;
        out.w.x = point.x - end.x;
        out.w.y = point.y - end.y;
        out.w.z = point.z - end.z;
      }
      const direction: IAutoMovieVector3 = work.direction;
      direction.x = a.x - centre.x;
      direction.y = a.y - centre.y;
      direction.z = a.z - centre.z;
      const first: IVertex = work.supports[0]!;
      support(direction, first);
      let simplex: ISimplex = work.first;
      let reduced: ISimplex = work.second;
      alone(simplex, first);
      let used: number = 1;
      let v: IAutoMovieVector3 = first.w;
      let parameter: number = first.end;
      for (let step: number = 0; step < limit; step++) {
        const vv: number = dot(v, v);
        if (vv <= toleranceSquared)
          return deepest(a, b) ?? parameter;
        // Keep active support records intact while adding the fourth possible one.
        let free: number = 0;
        while ((used & (1 << free)) !== 0) ++free;
        const next: IVertex = work.supports[free]!;
        direction.x = -v.x;
        direction.y = -v.y;
        direction.z = -v.z;
        support(direction, next);
        // The difference lies where v.x >= v.w, so |v| - v.w/|v| bounds the gap.
        if (vv - dot(v, next.w) <= tolerance * Math.sqrt(vv)) break;
        let duplicate: boolean = false;
        for (let i: number = 0; i < simplex.size; ++i) {
          const prior: IVertex = simplex.vertices[i]!;
          if (prior.vertex === next.vertex && prior.end === next.end) {
            duplicate = true;
            break;
          }
        }
        if (duplicate) break;
        simplex.vertices[simplex.size++] = next;
        if (!nearest(simplex, reduced, work))
          return (
            deepest(a, b) ?? enclosing(simplex.vertices) ?? parameter
          );
        const u: IAutoMovieVector3 = combined(reduced, work.ray);
        if (dot(u, u) >= vv) break;
        const previous: ISimplex = simplex;
        simplex = reduced;
        reduced = previous;
        v = u;
        used = 0;
        parameter = 0;
        for (let i: number = 0; i < simplex.size; ++i) {
          const point: IVertex = simplex.vertices[i]!;
          used |= 1 << point.slot;
          parameter += simplex.weights[i]! * point.end;
        }
      }
      return Math.min(1, Math.max(0, parameter));
    };
  }

  /*
   * The parameter minimising the greatest face plane distance along the segment,
   * when that least value is not positive; null when the segment stays outside
   * the solid.
   */
  export function prepareDeepestSegment(
    faces: readonly Pick<IAutoMoviePhysicalHullFaces.IFace, "normal" | "offset">[],
  ): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number | null {
    return (a, b) => {
      const e: IAutoMovieVector3 = minus(b, a);
      const level: Float64Array = new Float64Array(faces.length);
      const slope: Float64Array = new Float64Array(faces.length);
      for (let f: number = 0; f < faces.length; f++) {
        level[f] = dot(faces[f]!.normal, a) - faces[f]!.offset;
        slope[f] = dot(faces[f]!.normal, e);
      }
      // The plane greatest just after the start: the steepest among equals.
      let current: number = 0;
      for (let f: number = 0; f < level.length; f++) {
        const l: number = level[f]!;
        if (
          l > level[current]! ||
          (l === level[current]! && slope[f]! > slope[current]!)
        )
          current = f;
      }
      let t: number = 0;
      while (slope[current]! < 0) {
        let meet: number = 1;
        let after: number = -1;
        for (let f: number = 0; f < level.length; f++) {
          if (slope[f]! <= slope[current]!) continue;
          const s: number =
            (level[current]! - level[f]!) / (slope[f]! - slope[current]!);
          if (s < meet || (s === meet && after >= 0 && slope[f]! > slope[after]!)) {
            meet = s;
            after = f;
          }
        }
        if (after < 0) {
          t = 1;
          break;
        }
        t = Math.max(t, meet);
        current = after;
      }
      return level[current]! + slope[current]! * t > 0 ? null : t;
    };
  }
}

/*
 * A support point of the Minkowski difference: a hull vertex less a segment
 * end.
 */
interface IVertex {
  /*
   * The difference, metres.
   */ w: IAutoMovieVector3;
  /*
   * The hull vertex's index.
   */ vertex: number;
  /*
   * The segment end's parameter, 0 or 1.
   */ end: number;
  /* The support record's slot in this workspace. */
  slot: number;
}

/*
 * Fixed support references and barycentric weights, in projection order.
 */
interface ISimplex {
  size: number;
  vertices: IVertex[];
  weights: number[];
}

/*
 * Godot's GJK keeps four support records and two alternating simplices in
 * its workspace (modules/godot_physics_3d/gjk_epa.cpp, struct GJK). Use the
 * same bounded arrangement for our ordered Ericson projections.
 */
interface IHullSegmentWorkspace {
  supports: IVertex[];
  first: ISimplex;
  second: ISimplex;
  face: ISimplex;
  edge: ISimplex;
  direction: IAutoMovieVector3;
  ray: IAutoMovieVector3;
  measure: IAutoMovieVector3;

}

function vector(): IAutoMovieVector3 {
  return { x: 0, y: 0, z: 0 };
}

function simplexSlots(): ISimplex {
  return { size: 0, vertices: new Array<IVertex>(4), weights: [0, 0, 0, 0] };
}

function supportSlot(slot: number): IVertex {
  return { w: vector(), slot, vertex: 0, end: 0 };
}

function hullSegmentWorkspace(): IHullSegmentWorkspace {
  return {
    supports: [0, 1, 2, 3].map(supportSlot),
    first: simplexSlots(),
    second: simplexSlots(),
    face: simplexSlots(),
    edge: simplexSlots(),
    direction: vector(),
    ray: vector(),
    measure: vector(),
  };
}

function dot(p: IAutoMovieVector3, q: IAutoMovieVector3): number {
  return p.x * q.x + p.y * q.y + p.z * q.z;
}

function minus(p: IAutoMovieVector3, q: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: p.x - q.x, y: p.y - q.y, z: p.z - q.z };
}

function cross(p: IAutoMovieVector3, q: IAutoMovieVector3): IAutoMovieVector3 {
  return {
    x: p.y * q.z - p.z * q.y,
    y: p.z * q.x - p.x * q.z,
    z: p.x * q.y - p.y * q.x,
  };
}

function combined(
  simplex: ISimplex,
  out: IAutoMovieVector3,
): IAutoMovieVector3 {
  out.x = 0;
  out.y = 0;
  out.z = 0;
  for (let i: number = 0; i < simplex.size; ++i) {
    const w: IAutoMovieVector3 = simplex.vertices[i]!.w;
    const weight: number = simplex.weights[i]!;
    out.x += weight * w.x;
    out.y += weight * w.y;
    out.z += weight * w.z;
  }
  return out;
}

function keep(out: ISimplex, point: IVertex, weight: number): void {
  if (weight > 0) {
    const i: number = out.size++;
    out.vertices[i] = point;
    out.weights[i] = weight;
  }
}

function alone(out: ISimplex, point: IVertex): void {
  out.size = 0;
  keep(out, point, 1);
}

function copy(from: ISimplex, to: ISimplex): void {
  to.size = 0;
  for (let i: number = 0; i < from.size; ++i)
    keep(to, from.vertices[i]!, from.weights[i]!);
}

const TETRAHEDRON_FACES: readonly (readonly [
  number,
  number,
  number,
  number,
])[] = [
  [0, 1, 2, 3],
  [0, 2, 3, 1],
  [0, 3, 1, 2],
  [1, 3, 2, 0],
];

/*
 * The smallest face of a simplex holding its point nearest the origin, with
 * that point's weights. False when the origin lies inside a tetrahedron.
 */
function nearest(simplex: ISimplex, out: ISimplex, work: IHullSegmentWorkspace): boolean {
  const vertices: readonly IVertex[] = simplex.vertices;
  if (simplex.size === 1) {
    alone(out, vertices[0]!);
    return true;
  }
  if (simplex.size === 2) {
    edge(vertices[0]!, vertices[1]!, out);
    return true;
  }
  if (simplex.size === 3) {
    triangle(vertices[0]!, vertices[1]!, vertices[2]!, out, work);
    return true;
  }
  let found: boolean = false;
  let least: number = Infinity;
  const face: ISimplex = work.face;
  // A face is a candidate when the origin lies beyond it from the fourth
  // vertex; a flat tetrahedron offers every face.
  for (const [i, j, k, other] of TETRAHEDRON_FACES) {
    const p: IVertex = vertices[i]!;
    const q: IVertex = vertices[j]!;
    const r: IVertex = vertices[k]!;
    const opposite: IVertex = vertices[other]!;
    const n: IAutoMovieVector3 = cross(minus(q.w, p.w), minus(r.w, p.w));
    const side: number = dot(minus(opposite.w, p.w), n);
    if (-dot(p.w, n) * side >= 0 && side !== 0) continue;
    triangle(p, q, r, face, work);
    const u: IAutoMovieVector3 = combined(face, work.measure);
    const distance: number = dot(u, u);
    if (distance < least) {
      least = distance;
      found = true;
      copy(face, out);
    }
  }
  return found;
}

/*
 * The segment parameter of the origin's barycentric mix in a tetrahedron of the
 * difference that holds it, by its signed sub-volumes; null for a flat
 * tetrahedron.
 */
function enclosing(simplex: readonly IVertex[]): number | null {
  function volume(
    p: IAutoMovieVector3,
    q: IAutoMovieVector3,
    r: IAutoMovieVector3,
    s: IAutoMovieVector3,
  ): number {
    return dot(minus(q, p), cross(minus(r, p), minus(s, p)));
  }
  const p: IAutoMovieVector3 = simplex[0]!.w;
  const q: IAutoMovieVector3 = simplex[1]!.w;
  const r: IAutoMovieVector3 = simplex[2]!.w;
  const s: IAutoMovieVector3 = simplex[3]!.w;
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const total: number = volume(p, q, r, s);
  if (total === 0) return null;
  const weights: number[] = [
    volume(origin, q, r, s),
    volume(p, origin, r, s),
    volume(p, q, origin, s),
    volume(p, q, r, origin),
  ];
  return Math.min(
    1,
    Math.max(
      0,
      weights.reduce(
        (sum: number, w: number, i: number): number =>
          sum + (w / total) * simplex[i]!.end,
        0,
      ),
    ),
  );
}

/*
 * The point of a segment of the difference nearest the origin.
 */
function edge(p: IVertex, q: IVertex, out: ISimplex): void {
  const e: IAutoMovieVector3 = minus(q.w, p.w);
  const ee: number = dot(e, e);
  const t: number = ee > 0 ? -dot(p.w, e) / ee : 0;
  if (t <= 0) return alone(out, p);
  if (t >= 1) return alone(out, q);
  out.size = 0;
  keep(out, p, 1 - t);
  keep(out, q, t);
}

/*
 * The point of a triangle of the difference nearest the origin (Ericson 5.1.5).
 */
function triangle(
  p: IVertex,
  q: IVertex,
  r: IVertex,
  out: ISimplex,
  work: IHullSegmentWorkspace,
): void {
  const ab: IAutoMovieVector3 = minus(q.w, p.w);
  const ac: IAutoMovieVector3 = minus(r.w, p.w);
  const d1: number = -dot(ab, p.w);
  const d2: number = -dot(ac, p.w);
  if (d1 <= 0 && d2 <= 0) return alone(out, p);
  const d3: number = -dot(ab, q.w);
  const d4: number = -dot(ac, q.w);
  if (d3 >= 0 && d4 <= d3) return alone(out, q);
  out.size = 0;
  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const t: number = d1 / (d1 - d3);
    keep(out, p, 1 - t);
    keep(out, q, t);
    return;
  }
  const d5: number = -dot(ab, r.w);
  const d6: number = -dot(ac, r.w);
  if (d6 >= 0 && d5 <= d6) return alone(out, r);
  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const t: number = d2 / (d2 - d6);
    keep(out, p, 1 - t);
    keep(out, r, t);
    return;
  }
  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const t: number = (d4 - d3) / (d4 - d3 + (d5 - d6));
    keep(out, q, 1 - t);
    keep(out, r, t);
    return;
  }
  const total: number = va + vb + vc;
  // A triangle of no area: the nearest of its edges.
  if (total <= 0) {
    edge(p, q, out);
    const first: IAutoMovieVector3 = combined(out, work.measure);
    let least: number = dot(first, first);
    const candidate: ISimplex = work.edge;
    for (const start of [q, p]) {
      edge(start, r, candidate);
      const u: IAutoMovieVector3 = combined(candidate, work.measure);
      const distance: number = dot(u, u);
      if (distance < least) {
        least = distance;
        copy(candidate, out);
      }
    }
    return;
  }
  keep(out, p, va / total);
  keep(out, q, vb / total);
  keep(out, r, vc / total);
}
