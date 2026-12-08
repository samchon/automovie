import type {
  IAutoMovieFootprint,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareWalkingCorridor } from "../internal/navigation-mesh/prepareWalkingCorridor";
import type { IBinaryMinHeap } from "../internal/priority-queue/IBinaryMinHeap";
import { createBinaryMinHeap } from "../internal/priority-queue/createBinaryMinHeap";
import { clipAxisAlignedInterval } from "../internal/segment-geometry/clipAxisAlignedInterval";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";

/** Prepare routes for one upright body on a horizontal navigation mesh. */
export namespace AutoMovieEngineNavigationMesh {
  /** An axis-aligned prism with a rectangular XZ footprint. */
  export interface IObstacle {
    /** Four consecutive world corners in either winding. Y is ignored. */
    footprint: readonly IAutoMovieVector3[];

    /** Lowest world Y in metres, unbounded when absent. */
    bottom?: number;

    /** Highest world Y in metres, unbounded when absent. */
    top?: number;
  }

  /** An authored crossing between two points of the mesh. */
  export interface ILink {
    /** The authored label returned for this crossing. */
    id: string;

    /** Departure point in world metres on the mesh. */
    from: IAutoMovieVector3;

    /** Arrival point in world metres on the mesh. */
    to: IAutoMovieVector3;

    /** Nonnegative cost in walking metres, or endpoint distance when absent. */
    cost?: number;

    /** Whether the arrival point can also serve as the departure. */
    both?: boolean;
  }

  /** One horizontal walking region and the body crossing it. */
  export interface IProps {
    /** An axis-aligned rectangular outer ring and rectangular holes in XZ. */
    area: IAutoMovieFootprint;

    /** Horizontal ground elevation in world metres, default 0. */
    ground?: number;

    /** Obstructions with ordered vertical bounds, empty when absent. */
    obstacles?: readonly IObstacle[];

    /** Authored crossings, empty when absent. */
    links?: readonly ILink[];

    /** Radius of the body in metres, strictly positive. */
    radius: number;

    /** Height of the body above ground in metres, strictly positive. */
    height: number;

    /** Maximum walking incline in [0, 90] degrees, default 45. */
    slope?: number;

    /** Maximum ascent per ordinary step in metres, default 0. */
    step?: number;
  }

  /** A minimum-cost route, with its physical length. */
  export interface IRoute {
    /** From departure to arrival, in world metres. */
    waypoints: IAutoMovieVector3[];

    /** Authored crossings in travel order. */
    links: IRouteLink[];

    /** Sum of segment lengths in metres, including authored crossings. */
    length: number;
  }

  /** An authored crossing along one route segment. */
  export interface IRouteLink {
    /** Index of the waypoint the crossing starts at. */
    waypoint: number;

    /** Label supplied on the authored link. */
    link: string;
  }

  /** A fixed mesh and its world-space queries. */
  export interface IPrepared {
    /** Closed walkable rectangles in world metres. */
    polygons: readonly (readonly IAutoMovieVector3[])[];

    /** Nearest mesh point to a finite query within an inclusive 3D distance. */
    nearest: (
      point: IAutoMovieVector3,
      within: number,
    ) => IAutoMovieVector3 | null;

    /** Minimum-cost route between two mesh points, or a typed refusal. */
    route: (
      from: IAutoMovieVector3,
      to: IAutoMovieVector3,
    ) =>
      | IAutoMovieMotionPreparationSuccess<IRoute>
      | IAutoMovieEngineRefusal<RouteRefusal>;

    /** Whether the complete segment lies on the walking mesh. */
    clear: (from: IAutoMovieVector3, to: IAutoMovieVector3) => boolean;
  }

  /** The failed body, area, prism or crossing constraint. */
  export type RefusalKind = "radius" | "area" | "link";

  /** The failed endpoint or connectivity constraint. */
  export type RouteRefusal = "from" | "to" | "unreachable";

  /**
   * Fix body clearance, mesh topology and authored crossings before querying.
   *
   * The body's XZ envelope is the axis-aligned square circumscribing its disc.
   * Its centre stays in the inset outer ring and outside the expanded holes
   * and occupied prisms. A prism at exact headroom permits passage beneath it.
   * Ordinary walking stays at one elevation. Links bypass the walking
   * clearance between their endpoints, so author their traversal separately.
   *
   * Connected X-monotone corridors without links use Recast/Detour's funnel
   * (9f4ce64458df, DetourNavMeshQuery.cpp). The square offset is the rectangular case of
   * Clipper2's DoMiter (Godot 7c97c297793ce, thirdparty/clipper2).
   * Lozano-Pérez and Wesley's visibility graph finds the shortest path across
   * more general layouts and authored links. Equal costs keep the first discovery.
   * The search expands fixed nodes in XZ corner order, then authored link
   * endpoint order, when their accumulated costs tie.
   *
   * @param props Finite world-space positions and body limits. An omitted
   *   obstacle height bound is unbounded.
   * @returns The queries, or a refusal naming the input to change. The
   *   horizontal mesh cannot represent walking slopes or steps between levels.
   */
  export function prepare(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IPrepared>
    | IAutoMovieEngineRefusal<RefusalKind> {
    if (!Number.isFinite(props.radius) || props.radius <= 0)
      return refuse(
        "radius",
        "radius",
        props.radius,
        "Use a finite positive radius.",
      );
    if (!Number.isFinite(props.height) || props.height <= 0)
      return refuse(
        "area",
        "height",
        props.height,
        "Use a finite positive height.",
      );
    const slope: number = props.slope ?? 45;
    const step: number = props.step ?? 0;
    if (!(slope >= 0 && slope <= 90))
      return refuse(
        "area",
        "slope",
        slope,
        "Use an incline from 0 to 90 degrees.",
      );
    if (!Number.isFinite(step) || step < 0)
      return refuse("area", "step", step, "Use a finite nonnegative step.");
    const y: number = props.ground ?? 0;
    const head: number = y + props.height;
    if (!Number.isFinite(head))
      return refuse(
        "area",
        "ground",
        y,
        "Use a ground elevation with finite headroom.",
      );
    const outer: IRectangle | null = rectangle(props.area.outer.points);
    if (outer === null)
      return refuse("area", "area.outer", 0, "Use a rectangular XZ ring.");
    const inner: IRectangle = offset(outer, -props.radius);
    const cuts: IRectangle[] = [];
    for (const [index, ring] of props.area.holes.entries()) {
      const hole: IRectangle | null = rectangle(ring.points);
      if (
        hole === null ||
        hole.min.x <= outer.min.x ||
        hole.max.x >= outer.max.x ||
        hole.min.z <= outer.min.z ||
        hole.max.z >= outer.max.z
      )
        return refuse(
          "area",
          "area.holes[" + index + "]",
          0,
          "Use a rectangle strictly inside the outer ring.",
        );
      cuts.push(offset(hole, props.radius));
    }
    for (const [index, obstacle] of (props.obstacles ?? []).entries()) {
      const base: number = obstacle.bottom ?? -Infinity;
      const top: number = obstacle.top ?? Infinity;
      const cut: IRectangle | null = rectangle(obstacle.footprint);
      if (cut === null || !(base <= top))
        return refuse(
          "area",
          "obstacles[" + index + "]",
          0,
          "Use a rectangular prism with ordered bounds.",
        );
      if (base < head && top > y) cuts.push(offset(cut, props.radius));
    }
    const mesh: IPartition = partition(inner, cuts, y);
    if (mesh.cells.length === 0)
      return refuse(
        "area",
        "area",
        0,
        "Widen the walkable area or reduce the radius.",
      );
    const holds: (point: IAutoMovieVector3) => boolean = (
      point: IAutoMovieVector3,
    ): boolean =>
      point.y === y &&
      mesh.cells.some((cell: IRectangle): boolean =>
        covers(cell, point.x, point.z),
      );
    const clear: IPrepared["clear"] = prepareClear(mesh.cells, y);
    const nodes: IAutoMovieVector3[] = mesh.corners;
    const crossings: ICrossing[] = [];
    for (const [index, link] of (props.links ?? []).entries()) {
      if (!holds(link.from) || !holds(link.to))
        return refuse(
          "link",
          "links[" + index + "]",
          0,
          "Put both endpoints on the prepared mesh.",
        );
      const from: number = nodes.length;
      const to: number = from + 1;
      const length: number = distance(link.from, link.to);
      const cost: number = link.cost ?? length;
      if (!Number.isFinite(cost) || cost < 0)
        return refuse(
          "link",
          "links[" + index + "].cost",
          cost,
          "Use a finite nonnegative link cost.",
        );
      nodes.push({ ...link.from }, { ...link.to });
      crossings.push({ from, to, cost, length, link: link.id });
      if (link.both === true)
        crossings.push({ from: to, to: from, cost, length, link: link.id });
    }
    const corridor = crossings.length === 0
      ? prepareWalkingCorridor(mesh.cells, y)
      : null;
    const graph: IEdge[][] = nodes.map((): IEdge[] => []);
    for (let to: number = 1; corridor === null && to < nodes.length; ++to)
      for (let from: number = 0; from < to; ++from)
        if (clear(nodes[from]!, nodes[to]!)) {
          const length: number = distance(nodes[from]!, nodes[to]!);
          graph[from]!.push({ to, length, cost: length, link: null });
          graph[to]!.push({ to: from, length, cost: length, link: null });
        }
    for (const { from, ...edge } of crossings) graph[from]!.push(edge);
    const route: IPrepared["route"] = prepareRoute(
      nodes,
      graph,
      clear,
      holds,
      crossings.some((edge: ICrossing): boolean => edge.cost < edge.length),
      corridor,
    );
    return {
      success: true,
      value: {
        polygons: mesh.cells.map((cell: IRectangle): IAutoMovieVector3[] => [
          { ...cell.min, y },
          { x: cell.min.x, y, z: cell.max.z },
          { ...cell.max, y },
          { x: cell.max.x, y, z: cell.min.z },
        ]),
        nearest: prepareNearest(mesh.cells, y),
        route,
        clear,
      },
    };
  }
}

type RouteResult =
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineNavigationMesh.IRoute>
  | IAutoMovieEngineRefusal<AutoMovieEngineNavigationMesh.RouteRefusal>;

interface IPlanPoint {
  x: number;
  z: number;
}

interface IRectangle {
  min: IPlanPoint;
  max: IPlanPoint;
}

interface IPartition {
  cells: IRectangle[];
  corners: IAutoMovieVector3[];
}

interface IEdge {
  to: number;
  length: number;
  cost: number;
  link: string | null;
}

interface ICrossing extends IEdge {
  from: number;
}

interface IQueueEntry {
  node: number;
  cost: number;
}

interface IStep {
  from: number;
  edge: IEdge;
}

/** Recover the sides of a rectangle from its four consecutive corners. */
function rectangle(points: readonly IAutoMovieVector3[]): IRectangle | null {
  if (points.length !== 4) return null;
  const a: IAutoMovieVector3 = points[0]!;
  const c: IAutoMovieVector3 = points[2]!;
  const x: number = c.x - a.x;
  const z: number = c.z - a.z;
  if (x === 0 || z === 0 || !Number.isFinite(Math.hypot(x, z))) return null;
  const b: IAutoMovieVector3 = points[1]!;
  const d: IAutoMovieVector3 = points[3]!;
  if (
    !(
      (b.x === a.x && b.z === c.z && d.x === c.x && d.z === a.z) ||
      (d.x === a.x && d.z === c.z && b.x === c.x && b.z === a.z)
    )
  )
    return null;
  return {
    min: { x: Math.min(a.x, c.x), z: Math.min(a.z, c.z) },
    max: { x: Math.max(a.x, c.x), z: Math.max(a.z, c.z) },
  };
}

/** Miter each rectangle. Round an inexact offset toward less walkable area. */
function offset(rect: IRectangle, amount: number): IRectangle {
  return {
    min: { x: shift(rect.min.x, -amount), z: shift(rect.min.z, -amount) },
    max: { x: shift(rect.max.x, amount), z: shift(rect.max.z, amount) },
  };
}

function shift(value: number, delta: number): number {
  const shifted: number = value + delta;
  return Math.abs(shifted - value) < Math.abs(delta)
    ? AutoMovieEngineMath.adjacentFloat64(shifted, delta > 0)
    : shifted;
}

/** Partition at cut edges. Every open cell is wholly free or wholly blocked. */
function partition(
  inner: IRectangle,
  cuts: readonly IRectangle[],
  y: number,
): IPartition {
  const cells: IRectangle[] = [];
  const corners: IAutoMovieVector3[] = [];
  if (!(inner.min.x < inner.max.x && inner.min.z < inner.max.z))
    return { cells, corners };
  const xs: number[] = axisCuts(inner, cuts, "x");
  const zs: number[] = axisCuts(inner, cuts, "z");
  const admitted: boolean[][] = [];
  for (let x: number = 0; x < xs.length - 1; ++x) {
    const column: boolean[] = [];
    admitted.push(column);
    for (let z: number = 0; z < zs.length - 1; ++z) {
      const cell: IRectangle = {
        min: { x: xs[x]!, z: zs[z]! },
        max: { x: xs[x + 1]!, z: zs[z + 1]! },
      };
      const free: boolean = !cuts.some(
        (cut: IRectangle): boolean =>
          cut.min.x < cell.max.x &&
          cut.max.x > cell.min.x &&
          cut.min.z < cell.max.z &&
          cut.max.z > cell.min.z,
      );
      column.push(free);
      if (free) cells.push(cell);
    }
  }
  // A shortest walk can bend only at a reflex vertex or a point junction.
  for (let x: number = 1; x < xs.length - 1; ++x)
    for (let z: number = 1; z < zs.length - 1; ++z) {
      const sw: boolean = admitted[x - 1]![z - 1]!;
      const nw: boolean = admitted[x - 1]![z]!;
      const se: boolean = admitted[x]![z - 1]!;
      const ne: boolean = admitted[x]![z]!;
      const count: number = Number(sw) + Number(nw) + Number(se) + Number(ne);
      if (count === 3 || (count === 2 && sw === ne))
        corners.push({ x: xs[x]!, y, z: zs[z]! });
    }
  return { cells, corners };
}

function axisCuts(
  inner: IRectangle,
  cuts: readonly IRectangle[],
  axis: "x" | "z",
): number[] {
  const low: number = inner.min[axis];
  const high: number = inner.max[axis];
  const coordinates: number[] = [low, high];
  for (const cut of cuts) {
    if (cut.min[axis] > low && cut.min[axis] < high)
      coordinates.push(cut.min[axis]);
    if (cut.max[axis] > low && cut.max[axis] < high)
      coordinates.push(cut.max[axis]);
  }
  coordinates.sort((a: number, b: number): number => a - b);
  return coordinates.filter(
    (coordinate: number, index: number): boolean =>
      index === 0 || coordinate !== coordinates[index - 1],
  );
}

function covers(rect: IRectangle, x: number, z: number): boolean {
  return (
    x >= rect.min.x && x <= rect.max.x && z >= rect.min.z && z <= rect.max.z
  );
}

/** Cover the segment parameter by the union of its slab-clipped intervals. */
function prepareClear(
  cells: readonly IRectangle[],
  y: number,
): AutoMovieEngineNavigationMesh.IPrepared["clear"] {
  const axes: readonly ("x" | "z")[] = ["x", "z"];
  const policy = {
    vector: "endpoint",
    limit: 1,
    parallelTolerance: 0,
    parallelEquality: true,
    acceptsTouch: true,
  } as const;
  return (from: IAutoMovieVector3, to: IAutoMovieVector3): boolean => {
    if (from.y !== y || to.y !== y) return false;
    let first: number = 0;
    let limit: number = cells.length;
    const origin: number = from.x;
    const step: number = to.x - origin;
    if (cells.length > 1 && Number.isFinite(step)) {
      const magnitude: number = Math.abs(step);
      // The partition emits X strips in order. Compare their ends in the same
      // rounded parameter space as the slab clip, increasing with world X
      // even on a reverse query. A parallel query reads the closed X slabs.
      const coordinate: (x: number) => number =
        step === 0 ? (x) => x : (x) => (x - origin) / magnitude;
      const direction: number = Math.sign(step);
      const low: number = step === 0 ? origin : Math.min(0, direction);
      const high: number = step === 0 ? origin : Math.max(0, direction);
      first = AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        cells.length,
        (index: number): number => coordinate(cells[index]!.max.x),
      )(low);
      limit = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        cells.length,
        (index: number): number => coordinate(cells[index]!.min.x),
      )(high);
    }
    const intervals: [number, number][] = [];
    for (let index: number = first; index < limit; ++index) {
      const span: [number, number] | null = clipAxisAlignedInterval(
        axes,
        from,
        to,
        cells[index]!,
        policy,
      );
      if (span === null) continue;
      if (span[0] === 0 && span[1] === 1) return true;
      intervals.push(span);
    }
    intervals.sort(
      (a: [number, number], b: [number, number]): number => a[0] - b[0],
    );
    let reached: number = 0;
    for (const [start, end] of intervals) {
      if (start > reached) return false;
      reached = Math.max(reached, end);
      if (reached === 1) return true;
    }
    return false;
  };
}

function prepareNearest(
  cells: readonly IRectangle[],
  y: number,
): AutoMovieEngineNavigationMesh.IPrepared["nearest"] {
  return (
    point: IAutoMovieVector3,
    within: number,
  ): IAutoMovieVector3 | null => {
    // dtNavMeshQuery::findNearestPoly (9f4ce64458df, zlib) validates its
    // query centre before looking for a polygon.
    if (
      !Number.isFinite(point.x) ||
      !Number.isFinite(point.y) ||
      !Number.isFinite(point.z)
    )
      return null;
    let best: IAutoMovieVector3 | null = null;
    let budget: number = within;
    const dy: number = point.y - y;
    for (const cell of cells) {
      const x: number = AutoMovieEngineMath.clamp(
        point.x,
        cell.min.x,
        cell.max.x,
      );
      const z: number = AutoMovieEngineMath.clamp(
        point.z,
        cell.min.z,
        cell.max.z,
      );
      const reach: number = Math.hypot(x - point.x, dy, z - point.z);
      if (reach < budget || (reach === budget && best === null)) {
        best = { x, y, z };
        budget = reach;
      }
    }
    return best;
  };
}

/**
 * Search visibility edges and authored crossings with Godot's heap and strict
 * relaxation (7c97c297793ce, nav_mesh_queries_3d.cpp, build_path_corridor).
 * A discounted link can beat any distance estimate, so use zero heuristic.
 */
function prepareRoute(
  nodes: readonly IAutoMovieVector3[],
  graph: readonly (readonly IEdge[])[],
  clear: AutoMovieEngineNavigationMesh.IPrepared["clear"],
  holds: (point: IAutoMovieVector3) => boolean,
  hasShortcut: boolean,
  corridor: ReturnType<typeof prepareWalkingCorridor>,
): AutoMovieEngineNavigationMesh.IPrepared["route"] {
  const start: number = nodes.length;
  const goal: number = start + 1;
  return (from: IAutoMovieVector3, to: IAutoMovieVector3): RouteResult => {
    if (!holds(from))
      return refuse("from", "from", from.y, "Project the start onto the mesh.");
    if (!holds(to))
      return refuse("to", "to", to.y, "Project the end onto the mesh.");
    const direct: boolean = clear(from, to);
    const directLength: number = distance(from, to);
    if (direct && !hasShortcut)
      return {
        success: true,
        value: {
          waypoints: [{ ...from }, { ...to }],
          links: [],
          length: directLength,
        },
      };
    if (corridor !== null) {
      const waypoints = corridor(from, to);
      let length = 0;
      for (let i = 1; i < waypoints.length; ++i)
        length += distance(waypoints[i - 1]!, waypoints[i]!);
      return { success: true, value: { waypoints, length, links: [] } };
    }
    const queue: IBinaryMinHeap<IQueueEntry> = createBinaryMinHeap(
      (a: IQueueEntry, b: IQueueEntry): boolean =>
        a.cost < b.cost || (a.cost === b.cost && a.node < b.node),
    );
    const costs: number[] = new Array<number>(goal + 1).fill(Infinity);
    const previous: (IStep | undefined)[] = new Array<IStep | undefined>(
      goal + 1,
    );
    const relax: (node: number, edge: IEdge) => void = (
      node: number,
      edge: IEdge,
    ): void => {
      const cost: number = costs[node]! + edge.cost;
      if (cost >= costs[edge.to]!) return;
      costs[edge.to] = cost;
      previous[edge.to] = { from: node, edge };
      queue.push({ node: edge.to, cost });
    };
    const walk: (
      node: number,
      next: number,
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ) => void = (
      node: number,
      next: number,
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ): void => {
      if (!clear(a, b)) return;
      const length: number = distance(a, b);
      relax(node, { to: next, length, cost: length, link: null });
    };
    costs[start] = 0;
    if (direct)
      relax(start, {
        to: goal,
        length: directLength,
        cost: directLength,
        link: null,
      });
    nodes.forEach((point: IAutoMovieVector3, node: number): void =>
      walk(start, node, from, point),
    );
    while (queue.size() > 0) {
      const { node, cost }: IQueueEntry = queue.pop();
      if (cost !== costs[node]) continue;
      if (node === goal)
        return {
          success: true,
          value: buildRoute(nodes, previous, from, to, goal),
        };
      for (const edge of graph[node]!) relax(node, edge);
      walk(node, goal, nodes[node]!, to);
    }
    return refuse("unreachable", "to", 0, "Connect the two parts of the mesh.");
  };
}

function buildRoute(
  nodes: readonly IAutoMovieVector3[],
  previous: readonly (IStep | undefined)[],
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  goal: number,
): AutoMovieEngineNavigationMesh.IRoute {
  const steps: IEdge[] = [];
  for (
    let step: IStep | undefined = previous[goal];
    step !== undefined;
    step = previous[step.from]
  )
    steps.push(step.edge);
  const waypoints: IAutoMovieVector3[] = [{ ...from }];
  const links: AutoMovieEngineNavigationMesh.IRouteLink[] = [];
  let length: number = 0;
  for (const step of steps.reverse()) {
    if (step.link !== null)
      links.push({ waypoint: waypoints.length - 1, link: step.link });
    else if (step.length === 0 && steps.length > 1) continue;
    waypoints.push({ ...(step.to === goal ? to : nodes[step.to]!) });
    length += step.length;
  }
  return { waypoints, links, length };
}

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function refuse<Kind extends string>(
  type: Kind,
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<Kind> {
  return { success: false, type, axis, value, feasible: null, fix };
}
