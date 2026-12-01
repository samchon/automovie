import type {
  AutoMovieVector2Tuple,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshIncidence,
  IAutoMovieSolidMeshPlan,
  IAutoMovieSolidMeshPlanConstructionRefusal,
} from "@automovie/interface";

import { AutoMovieEngineSolidMeshConstraints } from "./AutoMovieEngineSolidMeshConstraints";
import { AutoMovieEngineSolidMeshIncidence } from "./AutoMovieEngineSolidMeshIncidence";
import { insertSolidMeshPoints } from "./construction/internal/insertSolidMeshPoints";
import { isOnSolidChartSegment } from "./construction/internal/isOnSolidChartSegment";
import { legalizeSolidMesh } from "./construction/internal/legalizeSolidMesh";
import { orientSolidChart } from "./construction/internal/orientSolidChart";
import { probeSolidMesh } from "./construction/internal/probeSolidMesh";
import { regionSolidMesh } from "./construction/internal/regionSolidMesh";
import { triangulateSolidBoundary } from "./construction/internal/triangulateSolidBoundary";
import { witnessSolidChartTriangle } from "./construction/internal/witnessSolidChartTriangle";

/**
 * A finite visibility triangulation of an indexed native-chart partition.
 *
 * Boundary segments, including retained-grid boundaries, already describe the
 * source partition. Their subdivision preserves authoritative IDs. Visible
 * bridges join kept boundary components without crossing any existing edge or
 * passing through a third vertex; each resulting boundary is ear-triangulated,
 * kept interior points are inserted, and every free diagonal is then flipped
 * until the plan is the constrained Delaunay triangulation in the caller's
 * uniform metric (`legalizeSolidMesh`), so a dense rail keeps no triangle of
 * its own consecutive vertices. The finished triangles are read against the
 * residual membership once per constraint-bounded region (`regionSolidMesh`):
 * each triangle with a represented strict centroid is sampled and must be kept,
 * and an exactly positive triangle too thin for one, which an exact insertion
 * split of ulp-collinear grid points makes, takes its region's reading. A
 * region with no sampled triangle is a named failure. Each bridge is the
 * shortest visible one in the caller's uniform metric, the legalization's own,
 * so it joins its components where they stand closest (matching phase across a
 * periodic band); original endpoint IDs and the integer turn only break exact
 * ties. The metric's phase scale carries the length unit, so the choice is
 * unchanged by length units. This is a final index plan: it evaluates no
 * surface and constructs no point.
 *
 * Periodic visibility uses the shortest phase images (both at a half-period
 * tie). An untriangulated kept component is a named search failure, not a proof
 * of an invalid source or permission to omit that component. This finite
 * local-image search is not a complete solver for arbitrary spiral regions.
 */
export namespace AutoMovieEngineSolidMeshPlan {
  /**
   * Plan every kept triangular face or return the failed visibility premise.
   *
   * @param vertices Existing indexed positions; no coordinate is changed.
   * @param constraints Original boundary primitives in their native cover.
   * @param keeps Interior membership of the desired residual source partition.
   * @param period Positive phase period, absent for a planar chart.
   * @param indexed Whether the consumer drops explicit lifts into a global
   *   index buffer; then half-period ties are unavailable.
   * @param occupied Immutable prior global endpoint-pair keys `minID/maxID`;
   *   new interior bridges/ears cannot reuse them. Existing source boundaries
   *   retain their identities and final global incidence belongs to the
   *   caller.
   * @param scale Phase scale of the uniform metric the bridges are chosen and
   *   the free diagonals legalized in, positive and finite, length units per
   *   radian; 1 reads the chart as given.
   * @param local A quadrilateral's own first fundamental form from its vertex
   *   IDs and chart points, `[shear, scale]`, which legalization reads in place
   *   of `scale` (`legalizeSolidMesh`); absent, the free diagonals are
   *   legalized in `scale` too.
   * @returns Positive native-chart index triples with split-source provenance,
   *   or a refusal: `partition`, with the refused probe, when a planned
   *   triangle leaves the kept source partition, and `construction` for every
   *   other failure.
   */
  export function triangulate(
    vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
    constraints: readonly IAutoMovieSolidMeshConstraints.ISegment[],
    keeps: (u: number, v: number) => boolean,
    period?: number,
    indexed: boolean = false,
    occupied?: ReadonlySet<string>,
    scale: number = 1,
    local?: (
      ids: readonly number[],
      charts: readonly [number, number][],
    ) => [number, number],
  ): IAutoMovieSolidMeshPlan.IResult {
    const splitResult: IAutoMovieResult<
      IAutoMovieSolidMeshConstraints.IEdge[]
    > = AutoMovieEngineSolidMeshConstraints.split(
      vertices,
      constraints,
      period,
    );
    if (!splitResult.success) return refused(splitResult.reason);
    const split: IAutoMovieSolidMeshConstraints.IEdge[] = splitResult.value;
    const edges: IAutoMovieSolidMeshConstraints.ISegment[] = [...split];
    if (vertices.size === 0)
      return { success: true, value: { triangles: [], constraints: split } };

    const initial: IAutoMovieResult<Component[]> = components(
      vertices,
      edges,
      keeps,
      period,
    );
    if (!initial.success) return refused(initial.reason);
    let boundaries: Component[] = initial.value;
    while (
      boundaries.some((component: Component): boolean => !component.outer)
    ) {
      const selected: number = boundaries.findIndex(
        (component: Component): boolean => !component.outer,
      );
      const joined: IAutoMovieResult<Candidate> = bridge(
        vertices,
        edges,
        boundaries,
        selected,
        keeps,
        period,
        occupied,
        scale,
      );
      if (!joined.success) return refused(joined.reason);
      edges.push(joined.value);
      const next: IAutoMovieResult<Component[]> = components(
        vertices,
        edges,
        keeps,
        period,
      );
      if (!next.success) return refused(next.reason);
      if (next.value.length >= boundaries.length)
        return refused(
          "visibility bridge did not merge kept boundary components",
        );
      boundaries = next.value;
    }
    const triangles: IAutoMovieSolidMeshPlan.ITriangle[] = [];
    for (const component of boundaries) {
      const made: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[]> =
        triangulateSolidBoundary(
          vertices,
          component.walk,
          period,
          indexed,
          occupied,
        );
      if (!made.success) return refused(made.reason);
      for (const triangle of made.value) {
        const points: Readonly<AutoMovieVector2Tuple>[] = triangle.vertices.map(
          (id: number, index: number): Readonly<AutoMovieVector2Tuple> => [
            vertices.get(id)![0],
            vertices.get(id)![1] + triangle.lifts[index]! * (period ?? 0),
          ],
        );
        const probed: IAutoMovieResult<Readonly<AutoMovieVector2Tuple>> =
          centroid(points);
        if (!probed.success)
          return refused(
            `boundary ear: ${probed.reason}; original vertices ${triangle.vertices.join("/")}; cover ${JSON.stringify(points)}`,
          );
        const probe: Readonly<AutoMovieVector2Tuple> = probed.value;
        if (!keeps(probe[0], probe[1]))
          return {
            success: false,
            type: "partition",
            reason: `native ear left the kept source partition; triangle ${JSON.stringify({ vertices: triangle.vertices, lifts: triangle.lifts, cover: points, probe })}`,
            probe: [probe[0], probe[1]],
          };
        triangles.push(triangle);
      }
    }
    const inserted: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[]> =
      insertSolidMeshPoints(vertices, split, triangles, keeps, period, indexed);
    if (!inserted.success) return refused(inserted.reason);
    const legalized: IAutoMovieResult<IAutoMovieSolidMeshPlan.ITriangle[]> =
      legalizeSolidMesh(
        vertices,
        split,
        inserted.value,
        period,
        indexed,
        occupied,
        scale,
        local,
      );
    if (!legalized.success) return refused(legalized.reason);
    const legal: IAutoMovieSolidMeshPlan.ITriangle[] = legalized.value;

    // Membership is read once per constraint-bounded region (regionSolidMesh): every triangle with a represented strict centroid
    // is sampled and must be kept, and a triangle too thin for one, which an exact split may make, takes its region's sampled reading.
    const regions: number[] = regionSolidMesh(legal, split);
    const covers: Readonly<AutoMovieVector2Tuple>[][] = legal.map(
      (
        triangle: IAutoMovieSolidMeshPlan.ITriangle,
      ): Readonly<AutoMovieVector2Tuple>[] =>
        triangle.vertices.map(
          (id: number, k: number): Readonly<AutoMovieVector2Tuple> => [
            vertices.get(id)![0],
            vertices.get(id)![1] + triangle.lifts[k]! * (period ?? 0),
          ],
        ),
    );
    const sampled: Set<number> = new Set();
    for (let index: number = 0; index < legal.length; index++) {
      const probed: IAutoMovieResult<Readonly<AutoMovieVector2Tuple>> =
        centroid(covers[index]!);
      if (!probed.success) continue;
      const probe: Readonly<AutoMovieVector2Tuple> = probed.value;
      if (!keeps(probe[0], probe[1]))
        return {
          success: false,
          type: "partition",
          reason: `inserted triangle left the kept source partition; triangle ${JSON.stringify({ vertices: legal[index]!.vertices, lifts: legal[index]!.lifts, cover: covers[index], probe })}`,
          probe: [probe[0], probe[1]],
        };
      sampled.add(regions[index]!);
    }
    const unread: number = regions.findIndex(
      (region: number): boolean => !sampled.has(region),
    );
    if (unread >= 0)
      return refused(
        `inserted grid triangle: visibility triangle has no represented strict centroid, nor any triangle of its constraint-bounded region; original vertices ${legal[unread]!.vertices.join("/")}; cover ${JSON.stringify(covers[unread])}`,
      );
    return { success: true, value: { triangles: legal, constraints: split } };
  }
}

/*
 * A planning failure other than a triangle leaving the kept partition.
 */
function refused(reason: string): IAutoMovieSolidMeshPlanConstructionRefusal {
  return { success: false, type: "construction", reason };
}

/*
 * One possible straight visibility edge, ordered by original endpoint IDs and
 * turn.
 */
type Candidate = IAutoMovieSolidMeshConstraints.ISegment;

/*
 * A kept left boundary, classified in its own finite native cover.
 */
interface Component {
  /*
   * Directed original-ID occurrences and cover lifts.
   */ walk: IAutoMovieSolidMeshIncidence.IWalk;
  /*
   * Whether the finite left probe is inside this zero-winding boundary.
   */ outer: boolean;
}

/*
 * Kept left boundary components; exact ray parity distinguishes finite outer
 * walks from holes.
 */
function components(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  keeps: (u: number, v: number) => boolean,
  period: number | undefined,
): IAutoMovieResult<Component[]> {
  const walks: IAutoMovieResult<IAutoMovieSolidMeshIncidence.IWalk[]> =
    AutoMovieEngineSolidMeshIncidence.walks(vertices, edges, period);
  if (!walks.success) return walks;
  const result: Component[] = [];
  for (const walk of walks.value) {
    const points: Readonly<AutoMovieVector2Tuple>[] = walk.vertices.map(
      (id: number, index: number): Readonly<AutoMovieVector2Tuple> => [
        vertices.get(id)![0],
        vertices.get(id)![1] + walk.lifts[index]! * (period ?? 0),
      ],
    );
    if (
      walk.winding === 0 &&
      points.length === 3 &&
      new Set(walk.vertices).size === 3 &&
      orientSolidChart(points[0]!, points[1]!, points[2]!) > 0
    ) {
      const strict: IAutoMovieResult<Readonly<AutoMovieVector2Tuple>> =
        centroid(points);
      if (!strict.success)
        return {
          success: false,
          reason: `arrangement face: ${strict.reason}; original vertices ${walk.vertices.join("/")}; cover ${JSON.stringify(points)}`,
        };
    }
    const probed: IAutoMovieResult<Readonly<AutoMovieVector2Tuple>> =
      probeSolidMesh(vertices, edges, walk, period);
    if (!probed.success) return probed;
    const probe: Readonly<AutoMovieVector2Tuple> = probed.value;
    if (!keeps(probe[0], probe[1])) continue;
    let inside: boolean = false;
    if (walk.winding === 0)
      for (let k: number = 0; k < points.length; k++) {
        const a: Readonly<AutoMovieVector2Tuple> = points[k]!;
        const b: Readonly<AutoMovieVector2Tuple> =
          points[(k + 1) % points.length]!;
        if (
          a[1] > probe[1] !== b[1] > probe[1] &&
          orientSolidChart(a, b, probe) * (b[1] > a[1] ? 1 : -1) > 0
        )
          inside = !inside;
      }
    result.push({ walk, outer: walk.winding === 0 && inside });
  }
  return { success: true, value: result };
}

/*
 * The shortest visible bridge from the selected component to any other, in the
 * face's uniform metric: `du^2 + (scale dv)^2`, the same metric the free
 * diagonals are legalized in (`legalizeSolidMesh`; George and
 * Borouchaki 1998), so a bridge joins its two boundaries where they stand
 * closest on the surface. On a periodic annulus (a station band between two
 * winding cycles) that is the pair at matching phase, a bridge straight across
 * the band. Original IDs and the turn only break exact length ties, for a
 * deterministic choice.
 *
 * Choosing by ID order instead (the earlier rule) let two cycles whose smallest
 * IDs stand half a period apart be bridged by a half-period diagonal: the ears
 * beside it then span more than half a period, which the cover rule refuses,
 * and the face was left untriangulated (a split band, 2026-11-08).
 *
 * The search is exact without ranking every pair: first each selected vertex's
 * own shortest candidate, those few ranked by length (then IDs and turn) and
 * tested for visibility in that order; then every other candidate strictly
 * shorter than the first visible one found, ranked the same way, since only
 * such a candidate could still beat it. Each candidate keeps the shortest phase
 * image allowed (both at a half-period tie, as before).
 */
function bridge(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  boundaries: readonly Component[],
  selected: number,
  keeps: (u: number, v: number) => boolean,
  period: number | undefined,
  occupied: ReadonlySet<string> | undefined,
  scale: number,
): IAutoMovieResult<Candidate> {
  type Ranked = { candidate: Candidate; length: number };
  /*
   * Whether a pair already holds a prior global edge, which no bridge may
   * reuse.
   */
  function taken(a: number, b: number): boolean {
    return occupied?.has(`${Math.min(a, b)}/${Math.max(a, b)}`) === true;
  }
  /*
   * Visit every candidate of a pair that may hold a bridge, with its squared
   * metric length. The visitor checks occupancy only for candidates it would
   * retain, since the candidate count grows with both boundaries' vertex counts.
   */
  function each(
    visit: (a: number, b: number, turn: number, length: number) => void,
  ): void {
    const span: number = period ?? 0;
    for (const a of boundaries[selected]!.walk.vertices) {
      const first: Readonly<AutoMovieVector2Tuple> = vertices.get(a)!;
      for (let j: number = 0; j < boundaries.length; j++) {
        if (j === selected) continue;
        for (const b of boundaries[j]!.walk.vertices) {
          if (a === b) continue;
          const last: Readonly<AutoMovieVector2Tuple> = vertices.get(b)!;
          const nearest: number =
            period === undefined
              ? 0
              : Math.round((first[1] - last[1]) / period);
          for (
            let turn: number = period === undefined ? 0 : nearest - 1;
            turn <= (period === undefined ? 0 : nearest + 1);
            turn++
          ) {
            const phase: number = last[1] + turn * span;
            if (period !== undefined && Math.abs(phase - first[1]) > period / 2)
              continue;
            const length: number =
              (last[0] - first[0]) ** 2 + (scale * (phase - first[1])) ** 2;
            visit(a, b, turn, length);
          }
        }
      }
    }
  }
  /*
   * Whether a candidate comes strictly before a ranked one in the exact total
   * order.
   */
  function sooner(
    a: number,
    b: number,
    turn: number,
    length: number,
    than: Ranked,
  ): boolean {
    return (
      (length - than.length ||
        a - than.candidate.a ||
        b - than.candidate.b ||
        turn - than.candidate.turn) < 0
    );
  }
  /*
   * The exact total order: length, then IDs and turn.
   */
  function before(x: Ranked, y: Ranked): number {
    return (
      x.length - y.length ||
      x.candidate.a - y.candidate.a ||
      x.candidate.b - y.candidate.b ||
      x.candidate.turn - y.candidate.turn
    );
  }
  /*
   * Null lets the search try a different ranked list if this list has no visible bridge.
   */
  function admit(list: Ranked[]): IAutoMovieResult<Ranked | null> {
    list.sort(before);
    for (const ranked of list) {
      const candidate: Candidate = ranked.candidate;
      const first: Readonly<AutoMovieVector2Tuple> = vertices.get(candidate.a)!;
      const last: Readonly<AutoMovieVector2Tuple> = vertices.get(candidate.b)!;
      const end: Readonly<AutoMovieVector2Tuple> = [
        last[0],
        last[1] + candidate.turn * (period ?? 0),
      ];
      const visible: IAutoMovieResult<boolean> = clear(
        vertices,
        edges,
        candidate,
        period,
      );
      if (!visible.success) return visible;
      if (!visible.value) continue;
      const middle: Readonly<AutoMovieVector2Tuple> = midpoint(first, end);
      if (
        (middle[0] === first[0] && middle[1] === first[1]) ||
        (middle[0] === end[0] && middle[1] === end[1])
      )
        continue;
      if (!isOnSolidChartSegment(first, end, middle)) {
        const witness: IAutoMovieResult<boolean> = witnessSolidChartTriangle(
          vertices,
          edges,
          candidate,
          middle,
          period,
        );
        if (!witness.success) return witness;
        if (!witness.value) continue;
      }
      if (keeps(middle[0], middle[1])) return { success: true, value: ranked };
    }
    return { success: true, value: null };
  }

  // Each selected vertex's own shortest candidate.
  const own: Map<number, Ranked> = new Map();
  each((a: number, b: number, turn: number, length: number): void => {
    const known: Ranked | undefined = own.get(a);
    if (known !== undefined && !sooner(a, b, turn, length, known)) return;
    if (taken(a, b)) return;
    own.set(a, { candidate: { a, b, turn }, length });
  });
  function label(c: Candidate): string {
    return `${c.a}/${c.b}/${c.turn}`;
  }
  const tested: Set<string> = new Set(
    [...own.values()].map((r: Ranked): string => label(r.candidate)),
  );
  const first: IAutoMovieResult<Ranked | null> = admit([...own.values()]);
  if (!first.success) return first;
  const found: Ranked | null = first.value;

  // Every other candidate that could still be shorter than it.
  const shorter: Ranked[] = [];
  each((a: number, b: number, turn: number, length: number): void => {
    if (found !== null && !sooner(a, b, turn, length, found)) return;
    if (taken(a, b)) return;
    const candidate: Candidate = { a, b, turn };
    if (!tested.has(label(candidate))) shorter.push({ candidate, length });
  });
  const better: IAutoMovieResult<Ranked | null> = admit(shorter);
  if (!better.success) return better;
  const chosen: Ranked | null = better.value ?? found;
  return chosen === null
    ? {
        success: false,
        reason:
          "visibility left a kept boundary without an admitted component bridge",
      }
    : { success: true, value: chosen.candidate };
}

/*
 * A strict represented centroid, never a silent empty-face classification at
 * rounded boundaries.
 */
function centroid(
  points: readonly Readonly<AutoMovieVector2Tuple>[],
): IAutoMovieResult<Readonly<AutoMovieVector2Tuple>> {
  const point: Readonly<AutoMovieVector2Tuple> = [
    points[0]![0] / 3 + points[1]![0] / 3 + points[2]![0] / 3,
    points[0]![1] / 3 + points[1]![1] / 3 + points[2]![1] / 3,
  ];
  return points.every(
    (corner: Readonly<AutoMovieVector2Tuple>, index: number): boolean =>
      orientSolidChart(corner, points[(index + 1) % 3]!, point) > 0,
  )
    ? { success: true, value: point }
    : {
        success: false,
        reason: "visibility triangle has no represented strict centroid",
      };
}

/*
 * Identity of an unoriented edge, including its relative cover turn.
 */
function key(edge: IAutoMovieSolidMeshConstraints.ISegment): string {
  return edge.a < edge.b || (edge.a === edge.b && edge.turn > 0)
    ? `${edge.a}/${edge.b}/${edge.turn}`
    : `${edge.b}/${edge.a}/${-edge.turn}`;
}

/*
 * A finite midpoint without adding two potentially large coordinates.
 */
function midpoint(
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
): Readonly<AutoMovieVector2Tuple> {
  return [
    a[0] === b[0] ? a[0] : a[0] / 2 + b[0] / 2,
    a[1] === b[1] ? a[1] : a[1] / 2 + b[1] / 2,
  ];
}

/*
 * Neighbour images cover comparisons with shortest-image visibility edges and
 * one-period primitives.
 */
function images(
  value: number,
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
  period: number | undefined,
): number[] | null {
  if (period === undefined) return [0];
  const middle: Readonly<AutoMovieVector2Tuple> = midpoint(a, b);
  const nearest: number = Math.round((middle[1] - value) / period);
  return [nearest - 1, nearest, nearest + 1];
}

/*
 * Refuse third vertices, edge intersections and coincident existing diagonals.
 */
function clear(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  candidate: IAutoMovieSolidMeshConstraints.ISegment,
  period: number | undefined,
): IAutoMovieResult<boolean> {
  const a: Readonly<AutoMovieVector2Tuple> = vertices.get(candidate.a)!;
  const stored: Readonly<AutoMovieVector2Tuple> = vertices.get(candidate.b)!;
  const b: Readonly<AutoMovieVector2Tuple> = [
    stored[0],
    stored[1] + candidate.turn * (period ?? 0),
  ];
  if (a[0] === b[0] && a[1] === b[1]) return { success: true, value: false };
  for (const entry of vertices) {
    const [id, point]: [number, Readonly<AutoMovieVector2Tuple>] = entry;
    const shifts: number[] | null = images(point[1], a, b, period);
    if (shifts === null)
      return {
        success: false,
        reason: "visibility vertex cover image is not representable",
      };
    for (const turn of shifts) {
      if (
        (id === candidate.a && turn === 0) ||
        (id === candidate.b && turn === candidate.turn)
      )
        continue;
      const lifted: Readonly<AutoMovieVector2Tuple> = [
        point[0],
        point[1] + turn * (period ?? 0),
      ];
      if (isOnSolidChartSegment(a, b, lifted))
        return { success: true, value: false };
    }
  }
  for (const edge of edges) {
    if (key(edge) === key(candidate)) return { success: true, value: false };
    const first: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.a)!;
    const last: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.b)!;
    const shifts: number[] | null = images(first[1], a, b, period);
    if (shifts === null)
      return {
        success: false,
        reason: "visibility edge cover image is not representable",
      };
    for (const turn of shifts) {
      const c: Readonly<AutoMovieVector2Tuple> = [
        first[0],
        first[1] + turn * (period ?? 0),
      ];
      const d: Readonly<AutoMovieVector2Tuple> = [
        last[0],
        last[1] + (turn + edge.turn) * (period ?? 0),
      ];
      if (
        orientSolidChart(a, b, c) * orientSolidChart(a, b, d) < 0 &&
        orientSolidChart(c, d, a) * orientSolidChart(c, d, b) < 0
      )
        return { success: true, value: false };
    }
  }
  return { success: true, value: true };
}
