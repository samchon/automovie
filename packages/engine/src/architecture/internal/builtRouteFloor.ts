import type {
  AutoMovieRingPlacement,
  IAutoMovieFootprintRing,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { closestSegmentDistanceSquared } from "../../math/internal/closestSegmentDistanceSquared";
import { AutoMovieEngineFootprintEpsilon } from "../../space/AutoMovieEngineFootprintEpsilon";
import { prepareSurfaceGround } from "../../space/internal/readSurfaceGround";
import { AutoMovieEngineSpace } from "../../space/AutoMovieEngineSpace";

/*
 * Where a disc of one radius can stand on one walkable surface, with the
 * staged obstacles of its space cut out, and the corners a shortest clear path
 * bends at.
 *
 * The clear region is the surface eroded by the disc. It is never built as a
 * polygon: an erosion changes topology wherever a hole or obstacle lies within
 * the radius of a wall or of another hole, and representing that needs a
 * polygon boolean the engine does not have, while a miter inset (the stock
 * building's wall setback) can only refuse it. The region is read instead
 * through its exact predicates. A point is clear when it lies on the surface,
 * outside every obstacle and at least the radius from every ring edge. A
 * segment between clear points is clear when every edge is at least the radius
 * away: it can then cross no edge, so it never leaves the region it started
 * in. Cuts may overlap each other and the outer ring, because no predicate
 * needs their union.
 *
 * Shortest paths in such a region are tangents and radius-`r` arcs round the
 * corners the region wraps: reflex vertices of the outer ring and convex
 * corners of holes and obstacles. Where two rings cross, the free region's
 * corner is convex, so no path bends there. Each arc is replaced by the
 * vertices of the polygon circumscribing it, in steps of at most a quarter of
 * a half turn, so every chord between them is tangent to the arc and stays
 * exactly `r` from its corner. A path through these nodes is clear and at most
 * the circumscription's excess longer than the exact one. A corner node under
 * too little headroom is dropped.
 *
 * Every ring is rewound so the free side lies to its left, which makes a right
 * turn the mark of a wrapped corner and makes the result independent of how a
 * ring was authored. Nodes are sorted by plan coordinates so the search's ties
 * fall the same way whatever the record order. Clearance compares against the
 * radius with a relative slack of 1e-9, which absorbs the rounding of nodes
 * placed exactly on an arc.
 *
 * The clearance tests read only the edges near the tested point or segment,
 * found in a uniform grid of cells over the floor's edges. A cell lists every
 * edge passing within a hair of it, and a test visits every cell within the
 * radius of what it tests, so an edge it skips is farther than the radius and
 * could not have failed the test: the answers are those of a test against
 * every edge.
 */
export function builtRouteFloor(
  props: builtRouteFloor.IProps,
): builtRouteFloor.IFloor {
  const outer: IAutoMovieVector3[] = wound(props.surface.polygon, true);
  const rimmed: IAutoMovieVector3[][] = [
    ...(props.surface.holes ?? []),
    ...props.flights,
  ].map((ring: readonly IAutoMovieVector3[]): IAutoMovieVector3[] =>
    wound(ring, false),
  );
  const cuts: IAutoMovieVector3[][] = [
    ...rimmed,
    ...props.obstacles.map(
      (ring: readonly IAutoMovieVector3[]): IAutoMovieVector3[] =>
        wound(ring, false),
    ),
  ];
  const rings: IAutoMovieVector3[][] = [outer, ...cuts];
  const edges: builtRouteFloor.IEdge[] = rings.flatMap(
    (ring: IAutoMovieVector3[]): builtRouteFloor.IEdge[] =>
      ring.map(
        (from: IAutoMovieVector3, index: number): builtRouteFloor.IEdge => ({
          from,
          to: ring[(index + 1) % ring.length]!,
          closest: AutoMovieEngineMath.prepareClosestPointOnSegmentXZ(
            from,
            ring[(index + 1) % ring.length]!,
          ),
        }),
      ),
  );
  const outerRing: IAutoMovieFootprintRing =
    AutoMovieEngineSpace.footprintRing(outer);
  const cutRings: IAutoMovieFootprintRing[] = cuts.map(
    (ring: IAutoMovieVector3[]): IAutoMovieFootprintRing =>
      AutoMovieEngineSpace.footprintRing(ring),
  );
  const floor: builtRouteFloor.IFloor = {
    space: props.space,
    surface: props.surface,
    radius: props.radius,
    headroom: props.headroom,
    outer: outerRing,
    cuts: cutRings,
    placeOuter: AutoMovieEngineSpace.prepareFootprintRingPlacement(outerRing),
    placeCuts: cutRings.map(
      (
        ring: IAutoMovieFootprintRing,
      ): ((x: number, z: number) => AutoMovieRingPlacement) =>
        AutoMovieEngineSpace.prepareFootprintRingPlacement(ring),
    ),
    ground: prepareSurfaceGround(props.surface),
    rimmed: rimmed.length,
    edges,
    grid: edgeGrid(edges, props.radius),
    corners: [],
    visibility: new Map(),
  };
  const corners: IAutoMovieVector3[] = rings
    .flatMap((ring: IAutoMovieVector3[]): IAutoMovieVector3[] =>
      arcNodes(ring, props.radius),
    )
    .filter(
      (node: IAutoMovieVector3): boolean =>
        builtRouteFloor.clear(floor, node) && floor.headroom(node),
    )
    .sort(
      (a: IAutoMovieVector3, b: IAutoMovieVector3): number =>
        a.x - b.x || a.z - b.z,
    );
  floor.corners = corners.filter(
    (node: IAutoMovieVector3, index: number): boolean =>
      index === 0 ||
      node.x !== corners[index - 1]!.x ||
      node.z !== corners[index - 1]!.z,
  );
  return floor;
}

export namespace builtRouteFloor {
  /*
   * What one floor is prepared from.
   */
  export interface IProps {
    space: string;
    surface: IAutoMovieSurface;

    /*
     * Footprints of raised connector runs over the surface. Like the
     * surface's holes their rims stay on the floor, because a connector's own
     * stop lies on the rim at its foot.
     */
    flights: readonly (readonly IAutoMovieVector3[])[];

    /*
     * Staged obstacle footprints in the surface's space; their rims are off
     * the floor.
     */
    obstacles: readonly (readonly IAutoMovieVector3[])[];
    radius: number;

    /*
     * Is there room for the mover's height above the plan point?
     */
    headroom: (point: IAutoMovieVector3) => boolean;
  }

  /*
   * One prepared walkable surface. Plan points are world XZ with `y = 0`.
   */
  export interface IFloor {
    space: string;
    surface: IAutoMovieSurface;
    radius: number;
    headroom: (point: IAutoMovieVector3) => boolean;

    /*
     * The surface's outer ring, wound with the free side to its left.
     */
    outer: IAutoMovieFootprintRing;

    /*
     * Holes, flights and then obstacles, wound with the free side to their
     * left.
     */
    cuts: IAutoMovieFootprintRing[];

    /*
     * How many leading cuts keep their rim on the floor: the holes and the
     * flights.
     */
    placeOuter: (x: number, z: number) => AutoMovieRingPlacement;

    /*
     * The placement readers of the cuts, aligned to them.
     */
    placeCuts: ((x: number, z: number) => AutoMovieRingPlacement)[];

    /*
     * The surface ground reader.
     */
    ground: (x: number, z: number) => number;

    rimmed: number;

    /*
     * Every ring edge, directed with the free side to its left.
     */
    edges: IEdge[];

    /*
     * The edges by grid cell, for the clearance tests.
     */
    grid: IGrid;

    /*
     * Clear arc nodes in plan-coordinate order, exact duplicates removed.
     */
    corners: IAutoMovieVector3[];

    /*
     * Memoized clear-segment answers between corners, keyed by the pair's
     * indices; the search owns the key.
     */
    visibility: Map<number, boolean>;
  }

  /*
   * One directed ring edge in plan.
   */
  export interface IEdge {
    from: IAutoMovieVector3;
    to: IAutoMovieVector3;
    closest: (point: IAutoMovieVector3) => IAutoMovieVector3;
  }

  /*
   * A uniform grid of square cells over the floor's edges.
   */
  export interface IGrid {
    /*
     * The low corner of cell (0, 0), plan metres.
     */
    x: number;
    z: number;

    /*
     * Cell side, metres.
     */
    size: number;
    columns: number;
    rows: number;

    /*
     * Distance every cell reach is widened by, so a rounding error in the
     * cell arithmetic only ever adds cells.
     */
    margin: number;

    /*
     * Edge indices passing near each cell, row-major.
     */
    cells: number[][];

    /*
     * Per edge, the last test that read it, so a test reads each edge once.
     */
    marks: Uint32Array;
    stamp: number;
  }

  /*
   * The nearest edge point to a plan point.
   */
  export interface INearest {
    point: IAutoMovieVector3;
    edge: IEdge;
    distance: number;
  }

  /*
   * Relative slack on the radius for clearance comparisons.
   */
  export const SLACK: number = 1e-9;

  /*
   * Is the plan point on the surface and outside every obstacle? Rims of the
   * surface and of its holes and flights belong to the surface, as the ground
   * query reads them; an obstacle's rim is off it.
   */
  export function holds(floor: IFloor, point: IAutoMovieVector3): boolean {
    if (floor.placeOuter(point.x, point.z) === "outside")
      return false;
    return floor.placeCuts.every(
      (
        place: (x: number, z: number) => AutoMovieRingPlacement,
        index: number,
      ): boolean => {
        const placement: AutoMovieRingPlacement = place(point.x, point.z);
        return index < floor.rimmed
          ? placement !== "inside"
          : placement === "outside";
      },
    );
  }

  /*
   * The nearest point of any ring edge to a plan point. Of equally near
   * edges the one with the lowest plan coordinates wins, so the answer does
   * not depend on ring or record order.
   */
  export function nearest(floor: IFloor, point: IAutoMovieVector3): INearest {
    let best: INearest = {
      point,
      edge: floor.edges[0]!,
      distance: Infinity,
    };
    for (const edge of floor.edges) {
      const candidate: IAutoMovieVector3 =
        edge.closest(point);
      const distance: number = Math.hypot(
        candidate.x - point.x,
        candidate.z - point.z,
      );
      if (
        distance < best.distance ||
        (distance === best.distance && edgeBefore(edge, best.edge))
      )
        best = { point: candidate, edge, distance };
    }
    return best;
  }

  /*
   * Can the disc stand at the plan point?
   */
  export function clear(floor: IFloor, point: IAutoMovieVector3): boolean {
    if (!holds(floor, point)) return false;
    const least: number = floor.radius * (1 - SLACK);
    return nearEdges(floor, point, point, (edge: IEdge): boolean => {
      const near: IAutoMovieVector3 =
        edge.closest(point);
      return Math.hypot(near.x - point.x, near.z - point.z) >= least;
    });
  }

  /*
   * Can the disc slide from one clear plan point to another?
   */
  export function sweep(
    floor: IFloor,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): boolean {
    const least: number = floor.radius * (1 - SLACK);
    return nearEdges(
      floor,
      a,
      b,
      (edge: IEdge): boolean =>
        closestSegmentDistanceSquared(a, b, edge.from, edge.to) >=
        least * least,
    );
  }

  /*
   * The clear plan point beside a connector stop: the stop itself when the
   * disc fits there, otherwise the point one radius from the nearest edge,
   * away from it. A stop on the rim, as a doorway connector's end on a room's
   * wall line or a stair's foot on its flight's rim is, steps in along that
   * edge's inward normal. Null when that point is not clear either, as at a
   * stop tucked into a corner.
   */
  export function approach(
    floor: IFloor,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 | null {
    if (clear(floor, point)) return point;
    const near: INearest = nearest(floor, point);
    const dx: number = near.edge.to.x - near.edge.from.x;
    const dz: number = near.edge.to.z - near.edge.from.z;
    const length: number = Math.hypot(dx, dz);
    // Off the rim, the direction away from the nearest edge point is the inward
    // one, because the caller holds the point on the floor. On the rim, within
    // the slack the ring classifier itself grants, that direction is undefined
    // or points out by a rounding error, so the edge's left normal, which faces
    // the free side, stands in.
    const inside: boolean = near.distance > AutoMovieEngineFootprintEpsilon;
    const nx: number = inside
      ? (point.x - near.point.x) / near.distance
      : -dz / length;
    const nz: number = inside
      ? (point.z - near.point.z) / near.distance
      : dx / length;
    const stand: IAutoMovieVector3 = {
      x: near.point.x + floor.radius * nx,
      y: 0,
      z: near.point.z + floor.radius * nz,
    };
    return clear(floor, stand) ? stand : null;
  }

  /*
   * A plan point raised to the surface's height there.
   */
  export function lift(
    floor: IFloor,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return {
      x: point.x,
      y: floor.ground(point.x, point.z),
      z: point.z,
    };
  }
}

/*
 * Does every edge near segment a-b, within the floor's radius, pass the
 * test? Each edge is tested once, in cell order from `a` toward `b`, and the
 * first failure ends the walk.
 */
function nearEdges(
  floor: builtRouteFloor.IFloor,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  test: (edge: builtRouteFloor.IEdge) => boolean,
): boolean {
  const grid: builtRouteFloor.IGrid = floor.grid;
  const stamp: number = ++grid.stamp;
  return gridCells(grid, a, b, floor.radius, (cell: number): boolean => {
    for (const index of grid.cells[cell]!) {
      if (grid.marks[index] === stamp) continue;
      grid.marks[index] = stamp;
      if (!test(floor.edges[index]!)) return false;
    }
    return true;
  });
}

/*
 * Grid the floor's edges in square cells about as many as the edges, never
 * smaller than the radius, so a short test reads a few cells and a cell holds
 * a few edges.
 */
function edgeGrid(
  edges: readonly builtRouteFloor.IEdge[],
  radius: number,
): builtRouteFloor.IGrid {
  let lowX: number = Infinity;
  let lowZ: number = Infinity;
  let highX: number = -Infinity;
  let highZ: number = -Infinity;
  for (const edge of edges) {
    lowX = Math.min(lowX, edge.from.x);
    lowZ = Math.min(lowZ, edge.from.z);
    highX = Math.max(highX, edge.from.x);
    highZ = Math.max(highZ, edge.from.z);
  }
  const width: number = highX - lowX;
  const depth: number = highZ - lowZ;
  const size: number = Math.max(
    radius,
    Math.sqrt((width * depth) / edges.length),
  );
  const columns: number = Math.max(1, Math.ceil(width / size));
  const rows: number = Math.max(1, Math.ceil(depth / size));
  const grid: builtRouteFloor.IGrid = {
    x: lowX,
    z: lowZ,
    size,
    columns,
    rows,
    margin: size * 1e-6,
    cells: Array.from({ length: columns * rows }, (): number[] => []),
    marks: new Uint32Array(edges.length),
    stamp: 0,
  };
  edges.forEach((edge: builtRouteFloor.IEdge, index: number): void => {
    gridCells(grid, edge.from, edge.to, 0, (cell: number): boolean => {
      grid.cells[cell]!.push(index);
      return true;
    });
  });
  return grid;
}

/*
 * Visit every grid cell holding a point within `reach` of segment a-b, plus a
 * few more, from `a`'s side toward `b`'s, until `visit` answers false.
 *
 * A point within `reach` of the segment lies within `reach` of some segment
 * point. In the point's column that segment point has an `x` within `reach` of
 * the column, so its `z` lies between the segment's heights at the ends of
 * that widened span; the point's row lies within `reach` of those. The rows
 * visited per column are exactly that band, widened by the margin. Columns
 * and rows past the grid are clamped onto its border, which only adds cells.
 */
function gridCells(
  grid: builtRouteFloor.IGrid,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  reach: number,
  visit: (cell: number) => boolean,
): boolean {
  const widen: number = reach + grid.margin;
  const lowX: number = Math.min(a.x, b.x);
  const highX: number = Math.max(a.x, b.x);
  const first: number = column(grid, lowX - widen);
  const last: number = column(grid, highX + widen);
  const rightward: boolean = a.x <= b.x;
  const upward: boolean = a.z <= b.z;
  for (let step: number = 0; step <= last - first; ++step) {
    const c: number = rightward ? first + step : last - step;
    const from: number = Math.max(lowX, grid.x + c * grid.size - widen);
    const to: number = Math.min(highX, grid.x + (c + 1) * grid.size + widen);
    let lowZ: number = Math.min(a.z, b.z);
    let highZ: number = Math.max(a.z, b.z);
    if (a.x !== b.x && from <= to) {
      const zFrom: number = a.z + ((b.z - a.z) * (from - a.x)) / (b.x - a.x);
      const zTo: number = a.z + ((b.z - a.z) * (to - a.x)) / (b.x - a.x);
      lowZ = Math.min(zFrom, zTo);
      highZ = Math.max(zFrom, zTo);
    }
    const bottom: number = row(grid, lowZ - widen);
    const top: number = row(grid, highZ + widen);
    for (let rise: number = 0; rise <= top - bottom; ++rise) {
      const r: number = upward ? bottom + rise : top - rise;
      if (!visit(r * grid.columns + c)) return false;
    }
  }
  return true;
}

function column(grid: builtRouteFloor.IGrid, x: number): number {
  return Math.min(
    grid.columns - 1,
    Math.max(0, Math.floor((x - grid.x) / grid.size)),
  );
}

function row(grid: builtRouteFloor.IGrid, z: number): number {
  return Math.min(
    grid.rows - 1,
    Math.max(0, Math.floor((z - grid.z) / grid.size)),
  );
}

/*
 * Plan-coordinate order of two directed edges: start point, then end point.
 */
function edgeBefore(
  a: builtRouteFloor.IEdge,
  b: builtRouteFloor.IEdge,
): boolean {
  return (
    (a.from.x - b.from.x ||
      a.from.z - b.from.z ||
      a.to.x - b.to.x ||
      a.to.z - b.to.z) < 0
  );
}

/*
 * Project a ring to plan and wind it positive (outer) or negative (hole,
 * flight or obstacle) by its own shoelace sign, so the free side is on the
 * left.
 */
function wound(
  ring: readonly IAutoMovieVector3[],
  positive: boolean,
): IAutoMovieVector3[] {
  const plan: IAutoMovieVector3[] = ring.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: point.x,
      y: 0,
      z: point.z,
    }),
  );
  return AutoMovieEngineSpace.footprintRing(plan).doubleArea > 0 === positive
    ? plan
    : plan.reverse();
}

/*
 * The circumscribed arc nodes of every wrapped corner of one wound ring.
 *
 * With the free side on the left, a corner the free region wraps is a right
 * turn. The free side's normal there sweeps clockwise from the incoming edge's
 * left normal to the outgoing one's, through the turn angle; that sweep is cut
 * into equal steps of at most 45 degrees, and each step contributes the vertex
 * at its middle direction, `r / cos(step / 2)` from the corner, where the two
 * tangents of its ends meet.
 */
function arcNodes(
  ring: readonly IAutoMovieVector3[],
  radius: number,
): IAutoMovieVector3[] {
  const nodes: IAutoMovieVector3[] = [];
  for (let index: number = 0; index < ring.length; ++index) {
    const before: IAutoMovieVector3 =
      ring[(index + ring.length - 1) % ring.length]!;
    const corner: IAutoMovieVector3 = ring[index]!;
    const after: IAutoMovieVector3 = ring[(index + 1) % ring.length]!;
    const ix: number = corner.x - before.x;
    const iz: number = corner.z - before.z;
    const ox: number = after.x - corner.x;
    const oz: number = after.z - corner.z;
    const cross: number = ix * oz - iz * ox;
    if (cross >= 0) continue;
    const turn: number = Math.atan2(cross, ix * ox + iz * oz);
    const steps: number = Math.ceil(-turn / MAX_ARC_STEP);
    const step: number = turn / steps;
    const reach: number = radius / Math.cos(step / 2);
    const normal: number = Math.atan2(ix, -iz);
    for (let part: number = 0; part < steps; ++part) {
      const direction: number = normal + (part + 0.5) * step;
      nodes.push({
        x: corner.x + reach * Math.cos(direction),
        y: 0,
        z: corner.z + reach * Math.sin(direction),
      });
    }
  }
  return nodes;
}

/*
 * Largest angle one circumscribed step covers, radians. At 45 degrees a node
 * stands at most 8.2% of the radius beyond the exact arc.
 */
const MAX_ARC_STEP: number = Math.PI / 4;
