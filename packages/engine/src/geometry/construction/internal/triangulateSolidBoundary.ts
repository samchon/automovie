import type {
  AutoMovieVector2Tuple,
  IAutoMovieResult,
  IAutoMovieSolidMeshIncidence,
  IAutoMovieSolidMeshPlan,
} from "@automovie/interface";

import { orientSolidChart } from "./orientSolidChart";

/*
 * Ear-remove one admitted positive, zero-winding native boundary walk.
 *
 * The incidence owner supplies a weakly simple face boundary after its hole
 * bridges. Repeated bridge endpoints are the same corner only when both their
 * original ID and cover lift agree. All other vertices, including collinear
 * subdivisions on a proposed diagonal, block the ear. Cover-aware output may
 * span half a phase period; indexed output requires strictly less because it
 * discards the lifts. Exhausted searches return a named failure with the
 * remaining prepared occurrences and edge turns, without another source query.
 *
 * This is the same convex-ear principle used by the repository's trianglesOf,
 * with a different admission boundary: native mixed-unit charts use exact
 * represented-point signs, rather than the free-form region's absolute area
 * tolerance. No free-form geometry predicate or caller is changed.
 *
 * Every ear uses the shorter original occurrence arc, tip ID and lift as its
 * integer key. A periodic cut additionally stays within the maximum phase
 * travel of two adjacent primitives in the supplied original walk, including
 * its bridges. This sampling-locality limit prevents unconstrained long fans;
 * it neither changes a coordinate nor ranks near-equal coordinate groups. Equal
 * keys retain the first occurrence in the supplied linear walk, so arbitrary
 * weak-walk rotation is not promised. Identical occurrence order, IDs/lifts and
 * all admission decisions imply identical integer selections at every length
 * unit. Rounded geometric admission can still differ.
 *
 * Locality remains a bounded heuristic: long primitives/bridges can make it
 * loose, and a valid walk needing a longer diagonal can be refused. It is
 * neither a complete triangulator nor a continuous world chord/normal bound.
 * Optional occupied global endpoint pairs exclude new interior diagonals while
 * original boundary links retain their declared source identity. This does not
 * certify vertex manifoldness or repair inconsistent source correspondence.
 */
export function triangulateSolidBoundary(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  walk: IAutoMovieSolidMeshIncidence.IWalk,
  period?: number,
  indexed: boolean = false,
  occupied?: ReadonlySet<string>,
): IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[]> {
  if (
    walk.winding !== 0 ||
    walk.vertices.length < 3 ||
    walk.vertices.length !== walk.lifts.length
  )
    return {
      success: false,
      reason:
        "kept boundary needs a zero-winding polygon with at least three occurrences",
    };
  if (period !== undefined && period <= 0)
    return {
      success: false,
      reason: "kept boundary needs a positive period",
    };
  const corners: Corner[] = [];
  for (let k: number = 0; k < walk.vertices.length; k++) {
    const id: number = walk.vertices[k]!;
    const lift: number = walk.lifts[k]!;
    const stored: Readonly<AutoMovieVector2Tuple> | undefined =
      vertices.get(id);
    if (stored === undefined || (period === undefined && lift !== 0))
      return {
        success: false,
        reason:
          "kept boundary has an unavailable endpoint or invalid cover occurrence",
      };
    const point: Readonly<AutoMovieVector2Tuple> = [
      stored[0],
      stored[1] + lift * (period ?? 0),
    ];
    corners.push({ id, lift, point, original: stored });
  }
  const working: number[] = corners.map(
    (_: Corner, index: number): number => index,
  );
  const phaseLimit: number =
    period === undefined ? Infinity : locality(corners);

  const triangles: IAutoMovieSolidMeshPlan.ITriangle[] = [];
  const links: Map<string, number> = new Map();
  for (let k: number = 0; k < corners.length; k++) {
    const corner: Corner = corners[k]!;
    const [key, turn]: [string, number] = identity(
      corner,
      corners[(k + 1) % corners.length]!,
    );
    const known: number | undefined = links.get(key);
    if (known !== undefined && known !== turn)
      return {
        success: false,
        reason:
          "kept boundary projects distinct cover edges onto the same global pair",
      };
    links.set(key, turn);
  }
  while (working.length >= 3) {
    let at: number = -1;
    let bestArc: number = Infinity;
    let bestId: number = Infinity;
    let bestLift: number = Infinity;
    for (let index: number = 0; index < working.length; index++) {
      const b: Corner = corners[working[index]!]!;
      const gap: number = Math.abs(
        working[(index + working.length - 1) % working.length]! -
          working[(index + 1) % working.length]!,
      );
      const arc: number = Math.min(gap, corners.length - gap);
      if (
        (at >= 0 && !precedes(arc, b, bestArc, bestId, bestLift)) ||
        !ear(
          corners,
          working,
          index,
          period,
          links,
          indexed,
          phaseLimit,
          occupied,
        )
      )
        continue;
      at = index;
      bestArc = arc;
      bestId = b.id;
      bestLift = b.lift;
    }
    if (at < 0)
      return {
        success: false,
        reason: `kept boundary has no admitted native-chart ear; state ${JSON.stringify(
          {
            remaining: working.map(
              (
                index: number,
              ): {
                occurrence: number;
                id: number;
                lift: number;
                point: Readonly<AutoMovieVector2Tuple>;
              } => ({
                occurrence: index,
                id: corners[index]!.id,
                lift: corners[index]!.lift,
                point: corners[index]!.point,
              }),
            ),
            links: [...links],
            period,
          },
        )}`,
      };
    const a: Corner =
      corners[working[(at + working.length - 1) % working.length]!]!;
    const b: Corner = corners[working[at]!]!;
    const c: Corner = corners[working[(at + 1) % working.length]!]!;
    const lifts: [number, number, number] = [
      0,
      b.lift - a.lift,
      c.lift - a.lift,
    ];
    triangles.push({ vertices: [a.id, b.id, c.id], lifts });
    for (const edge of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const [key, turn]: [string, number] = identity(edge[0]!, edge[1]!);
      links.set(key, turn);
    }
    working.splice(at, 1);
    if (working.length < 3) break;
  }
  return { success: true, value: triangles };
}

/*
 * One boundary occurrence; the same original ID can occur on another sheet.
 */
interface Corner {
  /*
   * Original shared vertex ID.
   */ id: number;
  /*
   * Explicit phase-cover image.
   */ lift: number;
  /*
   * Coordinate of that occurrence.
   */ point: Readonly<AutoMovieVector2Tuple>;
  /*
   * Original declared chart before its cover lift.
   */ original: Readonly<AutoMovieVector2Tuple>;
}

/*
 * A positive ear retains every other original boundary occurrence on or inside
 * its triangle.
 */
function ear(
  corners: readonly Corner[],
  working: readonly number[],
  at: number,
  period: number | undefined,
  links: ReadonlyMap<string, number>,
  indexed: boolean,
  phaseLimit: number,
  occupied: ReadonlySet<string> | undefined,
): boolean {
  const a: Corner =
    corners[working[(at + working.length - 1) % working.length]!]!;
  const b: Corner = corners[working[at]!]!;
  const c: Corner = corners[working[(at + 1) % working.length]!]!;
  if (
    a.id === b.id ||
    b.id === c.id ||
    c.id === a.id ||
    orientSolidChart(a.point, b.point, c.point) <= 0
  )
    return false;
  const span: number =
    Math.max(a.point[1], b.point[1], c.point[1]) -
    Math.min(a.point[1], b.point[1], c.point[1]);
  if (
    span > phaseLimit ||
    (period !== undefined &&
      (span > period / 2 || (indexed && span === period / 2)))
  )
    return false;
  const [key, turn]: [string, number] = identity(a, c);
  if (
    (occupied?.has(key) === true && !links.has(key)) ||
    (links.has(key) && links.get(key) !== turn) ||
    !represented(a, b, c, period, indexed, phaseLimit)
  )
    return false;
  // Godot 7c97c2977's Triangulate::snip reads the ear's coordinates once.
  // Keep the bounds closed as in Jolt 7f019b736a52's AABox::Contains (MIT).
  // A point outside this rectangle is outside the ear and the diagonal's box.
  const minX: number = Math.min(a.point[0], b.point[0], c.point[0]);
  const maxX: number = Math.max(a.point[0], b.point[0], c.point[0]);
  const minY: number = Math.min(a.point[1], b.point[1], c.point[1]);
  const maxY: number = Math.max(a.point[1], b.point[1], c.point[1]);
  for (const index of working) {
    const candidate: Corner = corners[index]!;
    const x: number = candidate.point[0];
    const y: number = candidate.point[1];
    if (x < minX || maxX < x || y < minY || maxY < y) continue;
    if (
      (candidate.id === a.id && candidate.lift === a.lift) ||
      (candidate.id === b.id && candidate.lift === b.lift) ||
      (candidate.id === c.id && candidate.lift === c.lift)
    )
      continue;
    const outside: boolean =
      orientSolidChart(a.point, b.point, candidate.point) < 0 ||
      orientSolidChart(b.point, c.point, candidate.point) < 0 ||
      orientSolidChart(c.point, a.point, candidate.point) < 0;
    if (!outside || !separable(a, c, candidate, period, indexed, phaseLimit))
      return false;
  }
  return true;
}

/*
 * Two adjacent supplied primitives define sampling locality without moving
 * points or inventing a length tolerance.
 */
function locality(corners: readonly Corner[]): number {
  let limit: number = 0;
  for (let k: number = 0; k < corners.length; k++) {
    const a: number = corners[k]!.point[1];
    const b: number = corners[(k + 1) % corners.length]!.point[1];
    const c: number = corners[(k + 2) % corners.length]!.point[1];
    limit = Math.max(limit, Math.abs(b - a) + Math.abs(c - b));
  }
  return limit;
}

/*
 * Equal keys keep the first supplied occurrence, preserving the weak-walk tie
 * premise.
 */
function precedes(
  arc: number,
  tip: Corner,
  bestArc: number,
  bestId: number,
  bestLift: number,
): boolean {
  if (arc < bestArc) return true;
  if (arc > bestArc) return false;
  if (tip.id < bestId) return true;
  if (tip.id > bestId) return false;
  return tip.lift < bestLift;
}

/*
 * Do not cut a boxed original point off behind a diagonal with no represented
 * strict triangle.
 */
function separable(
  a: Corner,
  b: Corner,
  point: Corner,
  period: number | undefined,
  indexed: boolean,
  phaseLimit: number,
): boolean {
  if (
    point.point[0] < Math.min(a.point[0], b.point[0]) ||
    point.point[0] > Math.max(a.point[0], b.point[0]) ||
    point.point[1] < Math.min(a.point[1], b.point[1]) ||
    point.point[1] > Math.max(a.point[1], b.point[1])
  )
    return true;
  const side: number = orientSolidChart(a.point, b.point, point.point);
  if (side === 0) return false;
  return side > 0
    ? represented(a, b, point, period, indexed, phaseLimit)
    : represented(b, a, point, period, indexed, phaseLimit);
}

/*
 * A straight global mesh edge cannot represent two different periodic
 * homotopies.
 */
function identity(a: Corner, b: Corner): [string, number] {
  return a.id === b.id
    ? [`${a.id}/${b.id}`, Math.abs(b.lift - a.lift)]
    : a.id < b.id
      ? [`${a.id}/${b.id}`, b.lift - a.lift]
      : [`${b.id}/${a.id}`, a.lift - b.lift];
}

/*
 * Test the actual output cover, preserving every vertex rather than clipping an
 * unrepresentable sliver.
 */
function represented(
  a: Corner,
  b: Corner,
  c: Corner,
  period: number | undefined,
  indexed: boolean,
  phaseLimit: number,
): boolean {
  const lifts: [number, number] = [b.lift - a.lift, c.lift - a.lift];
  const points: Readonly<AutoMovieVector2Tuple>[] = [
    a.original,
    [b.original[0], b.original[1] + lifts[0] * (period ?? 0)],
    [c.original[0], c.original[1] + lifts[1] * (period ?? 0)],
  ];
  const span: number =
    Math.max(points[0]![1], points[1]![1], points[2]![1]) -
    Math.min(points[0]![1], points[1]![1], points[2]![1]);
  if (
    span > phaseLimit ||
    (period !== undefined &&
      (span > period / 2 || (indexed && span === period / 2)))
  )
    return false;
  const center: Readonly<AutoMovieVector2Tuple> = [
    points[0]![0] / 3 + points[1]![0] / 3 + points[2]![0] / 3,
    points[0]![1] / 3 + points[1]![1] / 3 + points[2]![1] / 3,
  ];
  return points.every(
    (point: Readonly<AutoMovieVector2Tuple>, index: number): boolean =>
      orientSolidChart(point, points[(index + 1) % 3]!, center) > 0,
  );
}
