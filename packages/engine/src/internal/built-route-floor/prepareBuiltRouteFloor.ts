import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";
import type { IBuiltRouteFloorCut } from "./IBuiltRouteFloorCut";
import type { IBuiltRouteFloorEdge } from "./IBuiltRouteFloorEdge";
import type { IBuiltRouteFloorProps } from "./IBuiltRouteFloorProps";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineSpace } from "../../space/AutoMovieEngineSpace";
import { isBuiltRouteFloorPointClear } from "./isBuiltRouteFloorPointClear";
import { prepareBuiltRouteFloorEdgeGrid } from "./prepareBuiltRouteFloorEdgeGrid";

/**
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
export function prepareBuiltRouteFloor(
  props: IBuiltRouteFloorProps,
): IBuiltRouteFloor {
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
  const edges: IBuiltRouteFloorEdge[] = rings.flatMap(
    (ring: IAutoMovieVector3[]): IBuiltRouteFloorEdge[] =>
      ring.map(
        (from: IAutoMovieVector3, index: number): IBuiltRouteFloorEdge => ({
          from,
          to: ring[(index + 1) % ring.length]!,
          closest: AutoMovieEngineMath.prepareClosestPointOnSegmentXZ(
            from,
            ring[(index + 1) % ring.length]!,
          ),
        }),
      ),
  );
  const cutPlaces: IBuiltRouteFloorCut[] = cuts.map(
    (ring: IAutoMovieVector3[], index: number): IBuiltRouteFloorCut => ({
      place: AutoMovieEngineSpace.prepareFootprintRingPlacement(
        AutoMovieEngineSpace.footprintRing(ring),
      ),
      rimmed: index < rimmed.length,
    }),
  );
  const floor: IBuiltRouteFloor = {
    space: props.space,
    surface: props.surface,
    radius: props.radius,
    headroom: props.headroom,
    placeOuter: AutoMovieEngineSpace.prepareFootprintRingPlacement(
      AutoMovieEngineSpace.footprintRing(outer),
    ),
    cuts: cutPlaces,
    ground: props.ground,
    edges,
    grid: prepareBuiltRouteFloorEdgeGrid(edges, props.radius),
    corners: [],
    cornerDistances: null,
  };
  const corners: IAutoMovieVector3[] = rings
    .flatMap((ring: IAutoMovieVector3[]): IAutoMovieVector3[] =>
      arcNodes(ring, props.radius),
    )
    .filter(
      (node: IAutoMovieVector3): boolean =>
        isBuiltRouteFloorPointClear(floor, node) && floor.headroom(node),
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

/**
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

/**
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

/**
 * Largest angle one circumscribed step covers, radians. At 45 degrees a node
 * stands at most 8.2% of the radius beyond the exact arc.
 */
const MAX_ARC_STEP: number = Math.PI / 4;
