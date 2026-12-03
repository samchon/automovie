import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltRoute,
  IAutoMovieBuiltRouteCramped,
  IAutoMovieBuiltRouteCrampedLanding,
  IAutoMovieBuiltRouteLandingOffFloor,
  IAutoMovieBuiltRouteLowHeadroom,
  IAutoMovieBuiltRouteLowLanding,
  IAutoMovieBuiltRouteOffFloor,
  IAutoMovieBuiltRouteOpeningWithoutConnector,
  IAutoMovieBuiltRouteUnavailable,
  IAutoMovieBuiltRouteUnavailableLanding,
  IAutoMovieBuiltRouteUnreachable,
  IAutoMovieBuiltSpace,
  IAutoMovieBuiltSurface,
  IAutoMovieConnectorSectionAt,
  IAutoMovieConnectorState,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { readSurfaceGround } from "../space/internal/readSurfaceGround";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineBuiltEnvironment } from "./AutoMovieEngineBuiltEnvironment";
import { AutoMovieEngineBuiltEnvironmentWorkflow } from "./AutoMovieEngineBuiltEnvironmentWorkflow";
import { builtRouteFloor } from "./internal/builtRouteFloor";
import { builtRouteFloorSearch } from "./internal/builtRouteFloorSearch";
import { builtRouteHeap } from "./internal/builtRouteHeap";
import { builtRouteSimplify } from "./internal/builtRouteSimplify";

/*
 * Height above a floor beyond which a connector run counts as raised over
 * it, metres: far above the rounding of a level passage placed at floor
 * height and far below any step.
 */
const RAISED: number = 1e-6;

/** Plan walking routes through a built environment. */
export namespace AutoMovieEngineBuiltRoute {
  /**
   * Plan the shortest clear walking route between two points of a built
   * environment, or refuse with the cause and a fix.
   *
   * The route stays on the environment's walkable surfaces and changes space
   * only through declared connectors. A connector is used only in its permitted
   * direction, only where its usable width is at least twice the radius and
   * only where its clear height is at least the mover's height. A connector
   * whose operation currently stands in a state driven `forward` or `reverse`
   * runs only that way. On a floor, the route keeps the radius from every outer
   * edge, hole rim and obstacle: corners are rounded by the polygon that
   * circumscribes a radius arc, in steps of at most 45 degrees. A connector run
   * raised above a floor of a space it stops at, such as a stair flight over
   * the floor at its foot, is an obstacle on that floor across its width.
   * Within one space the route stays on one walkable surface, and surfaces that
   * touch are not joined. A connector stop counts when its route point lies on
   * a walkable surface of the space it serves. The route enters and leaves at
   * the clear point one radius from the floor edge beside that stop.
   *
   * At the planned second `at`, a surface or connector whose `availableFrom` is
   * later is not used. Where a space states a volume, the route stands and
   * bends only where that volume reaches the mover's height above the floor;
   * this is read at the ends, beside connector stops and at every bend, which
   * is exact over one convex cell above a level floor.
   *
   * Cost is plan length on floors and 3D route length through connectors. The
   * result is simplified by Ramer–Douglas–Peucker at `tolerance`. Floor points
   * are dropped only when the shortcut stays clear, and connector points only
   * within the connector's spare width.
   *
   * The answer is a pure function of the record and the props, whatever the
   * order of connectors, surfaces, obstacles or ring vertices. Equal routes are
   * resolved by connector id and stop index between spaces, and by plan
   * coordinates within one, lowest first. Clearance is compared with a relative
   * slack of 1e-9 of the radius.
   *
   * An unreachable goal is refused, never replaced by the nearest reachable
   * point. A refusal is `off-floor`, `cramped`, `unavailable` or `low-headroom`
   * for an end, or `unreachable` with the spaces reached and the typed blockers
   * on their frontier. Moving obstacles are not read; crowd steering owns
   * them.
   *
   * The polyline search follows Godot Engine's `NavMeshQueries3D` (MIT). The
   * simplification is ported from its `simplify_path_segment`. Clearance tests
   * read only the floor edges a uniform grid puts near them, which gives the
   * same answers as testing every edge.
   *
   * @param environment The built environment walked through.
   * @param props The ends, the radius, the mover's height, the planned second,
   *   the tolerance and any obstacles.
   * @returns The route, with world waypoints for `followPathMotion` or a crowd
   *   agent's goal and the legs it is made of, or the refusal.
   * @throws {Error} When the radius is not positive or an end names an
   *   undeclared space.
   */
  export function plan(
    environment: IAutoMovieBuiltEnvironment,
    props: IAutoMovieBuiltRoute.IProps,
  ): IAutoMovieBuiltRoute.IResult {
    // A zero radius would let a segment through an edge pass the clearance test.
    if (props.radius <= 0)
      throw new Error(
        `a route through built environment "${environment.id}" needs a positive radius, but was given ${props.radius}`,
      );
    const radius: number = props.radius;
    const connectors: IAutoMovieBuiltConnector[] = [
      ...environment.connectors,
    ].sort((a: IAutoMovieBuiltConnector, b: IAutoMovieBuiltConnector): number =>
      AutoMovieEngineText.compareCodeUnits(a.id, b.id),
    );
    const geometry: IConnectorGeometry[] = connectors.map((connector) => ({
      connector,
      spaces: AutoMovieEngineBuiltEnvironment.connectorStops(connector),
      lengths: cumulativeLengths(connector.route),
    }));
    const floorsOf: (space: string) => ISpaceFloors = floorReader(
      environment,
      geometry,
      props,
    );
    const start: IPlacedEnd = placeEnd(floorsOf, "from", props.from, props);
    if (start.success === false) return start;
    const goal: IPlacedEnd = placeEnd(floorsOf, "to", props.to, props);
    if (goal.success === false) return goal;

    const faults: IStopFault[] = [];
    const stops: IRouteNode[] = [];
    for (const route of geometry)
      if (open(route.connector, props.at))
        stops.push(...connectorNodes(route, floorsOf, faults));
    const nodes: IRouteNode[] = [start.node, goal.node, ...stops];
    nodes.forEach((node: IRouteNode, place: number): void => {
      node.place = place;
    });
    const floors: builtRouteFloor.IFloor[] = [];
    const connectorsSeen: IAutoMovieBuiltConnector[] = [];
    const byFloor: IRouteNode[][] = [];
    const byConnector: IRouteNode[][] = [];
    for (const node of [...nodes].sort((a: IRouteNode, b: IRouteNode): number =>
      AutoMovieEngineText.compareCodeUnits(a.key, b.key),
    )) {
      node.floorGroup = floors.indexOf(node.floor);
      if (node.floorGroup < 0) {
        node.floorGroup = floors.push(node.floor) - 1;
        byFloor.push([]);
      }
      byFloor[node.floorGroup]!.push(node);
      if (node.stop !== null) {
        node.connectorGroup = connectorsSeen.indexOf(node.stop.connector);
        if (node.connectorGroup < 0) {
          node.connectorGroup = connectorsSeen.push(node.stop.connector) - 1;
          byConnector.push([]);
        }
        byConnector[node.connectorGroup]!.push(node);
      }
    }

    const cost: number[] = nodes.map((): number => Infinity);
    cost[start.node.place] = 0;
    const back: (IRouteStep | undefined)[] = [];
    const settled: boolean[] = nodes.map((): boolean => false);
    const heap: builtRouteHeap.IHeap<IRouteEntry> = builtRouteHeap(
      (a: IRouteEntry, b: IRouteEntry): boolean =>
        a.cost < b.cost || (a.cost === b.cost && a.node.key < b.node.key),
    );
    /*
     * Offer a node a cost through one step, keeping only a strictly cheaper one.
     */
    function relax(node: IRouteNode, reach: number, step: IRouteStep): void {
      if (reach >= cost[node.place]!) return;
      cost[node.place] = reach;
      back[node.place] = step;
      heap.push({ node, cost: reach });
    }
    heap.push({ node: start.node, cost: 0 });
    while (heap.size() > 0) {
      const entry: IRouteEntry = heap.pop();
      const node: IRouteNode = entry.node;
      if (settled[node.place]) continue;
      settled[node.place] = true;
      if (node === goal.node) break;
      for (const next of byFloor[node.floorGroup]!) {
        if (next === node || settled[next.place]) continue;
        const path: IAutoMovieVector3[] | null = builtRouteFloorSearch(
          node.floor,
          node.point,
          next.point,
        );
        if (path === null) continue;
        relax(next, entry.cost + planLength(path), {
          from: node,
          leg: { type: "floor", floor: node.floor, path },
        });
      }
      if (node.stop === null) continue;
      const here: IRouteStop = node.stop;
      for (const next of byConnector[node.connectorGroup]!) {
        if (next === node || settled[next.place]) continue;
        const there: IRouteStop = next.stop!;
        if (!permits(here.connector, here.index, there.index)) continue;
        const span: IConnectorSpan = connectorSpan(here, there);
        if (span.width < 2 * radius || span.clearHeight < props.height) continue;
        relax(
          next,
          entry.cost +
            spatialDistance(
              builtRouteFloor.lift(node.floor, node.point),
              here.point,
            ) +
            span.length +
            spatialDistance(
              there.point,
              builtRouteFloor.lift(next.floor, next.point),
            ),
          { from: node, leg: { type: "connector", from: node, to: next, span } },
        );
      }
    }
    if (!settled[goal.node.place])
      return unreachable(
        environment,
        props,
        connectors,
        nodes,
        settled,
        goal.node,
        faults,
      );

    const steps: IRouteStep[] = [];
    for (let node: IRouteNode = goal.node; node !== start.node; ) {
      const step: IRouteStep = back[node.place]!;
      steps.push(step);
      node = step.from;
    }
    const legs: IAutoMovieBuiltRoute.ILeg[] = steps
      .reverse()
      .map(
        (step: IRouteStep): IAutoMovieBuiltRoute.ILeg =>
          realizeLeg(step.leg, props.tolerance, radius),
      )
      .filter(
        (leg: IAutoMovieBuiltRoute.ILeg): boolean => leg.waypoints.length >= 2,
      );
    const waypoints: IAutoMovieVector3[] = [];
    for (const leg of legs)
      for (const point of leg.waypoints)
        if (
          waypoints.length === 0 ||
          !AutoMovieEngineVector3.equals(waypoints[waypoints.length - 1]!, point)
        )
          waypoints.push(point);
    if (waypoints.length === 0)
      waypoints.push(builtRouteFloor.lift(start.node.floor, start.node.point));
    let length: number = 0;
    for (let index: number = 1; index < waypoints.length; ++index)
      length += spatialDistance(waypoints[index - 1]!, waypoints[index]!);
    return { success: true, value: { waypoints, legs, length } };
  }
}

/*
 * One searchable point: an end or a connector stop, standing clear on one
 * floor.
 */
interface IRouteNode {
  key: string;
  floor: builtRouteFloor.IFloor;

  /*
   * The clear plan point, `y = 0`.
   */
  point: IAutoMovieVector3;

  /*
   * The connector stop it stands beside, or null for an end.
   */
  stop: IRouteStop | null;

  /*
   * Its place among all the nodes, and its group among those sharing its floor
   * and its connector, each -1 until the search gathers the nodes.
   */
  place: number;
  floorGroup: number;
  connectorGroup: number;
}

/*
 * One stop of one connector, where its route serves a space.
 */
interface IRouteStop {
  connector: IAutoMovieBuiltConnector;
  geometry: IConnectorGeometry;

  /*
   * Index into the connector's stops: from, landings, to.
   */
  index: number;

  /*
   * Arc-length fraction of the route.
   */
  at: number;

  /*
   * The authored route point there.
   */
  point: IAutoMovieVector3;
}

interface IConnectorGeometry {
  connector: IAutoMovieBuiltConnector;
  spaces: readonly string[];
  lengths: readonly number[];
}

/*
 * A heap entry of the between-space search.
 */
interface IRouteEntry {
  node: IRouteNode;
  cost: number;
}

/*
 * How the search reached a node.
 */
interface IRouteStep {
  from: IRouteNode;
  leg: IRouteLeg;
}

/*
 * The unsimplified geometry of one stretch.
 */
type IRouteLeg = IRouteFloorLeg | IRouteConnectorLeg;

interface IRouteFloorLeg {
  type: "floor";
  floor: builtRouteFloor.IFloor;

  /*
   * Plan points, ends included.
   */
  path: IAutoMovieVector3[];
}

interface IRouteConnectorLeg {
  type: "connector";
  from: IRouteNode;
  to: IRouteNode;
  span: IConnectorSpan;
}

/*
 * The part of a connector route between two of its stops.
 */
interface IConnectorSpan {
  /*
   * Authored route points from the first stop to the second, both included.
   */
  points: IAutoMovieVector3[];

  /*
   * 3D arc length between the stops, metres.
   */
  length: number;

  /*
   * Least usable width over the span, metres; Infinity when the connector
   * states no section.
   */
  width: number;

  /*
   * Least clear height over the span, metres; Infinity when the connector
   * states no section.
   */
  clearHeight: number;
}

/*
 * The walkable surfaces of one space prepared as floors, in surface-id order,
 * split by whether they are available at the planned time.
 */
interface ISpaceFloors {
  available: builtRouteFloor.IFloor[];

  /*
   * Floors not yet available, each with the second it becomes so.
   */
  later: ILaterFloor[];
}

interface ILaterFloor {
  floor: builtRouteFloor.IFloor;
  availableFrom: number;
}

/*
 * Where an end stands, or why it cannot.
 */
type IPlacedEnd =
  | IPlacedNode
  | IAutoMovieBuiltRouteOffFloor
  | IAutoMovieBuiltRouteCramped
  | IAutoMovieBuiltRouteUnavailable
  | IAutoMovieBuiltRouteLowHeadroom;

interface IPlacedNode {
  success: true;
  node: IRouteNode;
}

/*
 * A connector stop that stands on no clear floor, with its connector.
 */
interface IStopFault {
  connector: IAutoMovieBuiltConnector;
  blocker:
    | IAutoMovieBuiltRouteLandingOffFloor
    | IAutoMovieBuiltRouteCrampedLanding
    | IAutoMovieBuiltRouteUnavailableLanding
    | IAutoMovieBuiltRouteLowLanding;
}

/*
 * The prepared walkable surfaces of each space, built on first use and taken
 * in surface-id order, each with the obstacles staged in its space and the
 * connector runs raised above it.
 */
function floorReader(
  environment: IAutoMovieBuiltEnvironment,
  connectors: readonly IConnectorGeometry[],
  props: IAutoMovieBuiltRoute.IProps,
): (space: string) => ISpaceFloors {
  const spaces = new Map<string, IAutoMovieBuiltSpace>();
  for (const space of environment.spaces)
    if (!spaces.has(space.id)) spaces.set(space.id, space);
  function spaceOf(id: string): IAutoMovieBuiltSpace {
    return spaces.get(id) ?? AutoMovieEngineBuiltEnvironmentWorkflow.requireSpace(environment, id);
  }
  spaceOf(props.from.space);
  spaceOf(props.to.space);
  const walkable = new Set(environment.walkable);
  const surfacesBySpace = new Map<string, IAutoMovieBuiltSurface[]>();
  for (const entry of environment.surfaces) {
    if (!walkable.has(entry.surface.id)) continue;
    const own = surfacesBySpace.get(entry.space);
    if (own === undefined) surfacesBySpace.set(entry.space, [entry]);
    else own.push(entry);
  }
  const obstaclesBySpace = new Map<string, (readonly IAutoMovieVector3[])[]>();
  for (const obstacle of props.obstacles ?? []) {
    const own = obstaclesBySpace.get(obstacle.space);
    if (own === undefined) obstaclesBySpace.set(obstacle.space, [obstacle.footprint]);
    else own.push(obstacle.footprint);
  }
  const connectorsBySpace = new Map<string, IConnectorGeometry[]>();
  for (const route of connectors)
    for (const space of new Set(route.spaces)) {
      const own = connectorsBySpace.get(space);
      if (own === undefined) connectorsBySpace.set(space, [route]);
      else own.push(route);
    }
  const prepared = new Map<string, ISpaceFloors>();
  return (space: string): ISpaceFloors => {
    const known: ISpaceFloors | undefined = prepared.get(space);
    if (known !== undefined) return known;
    const record: IAutoMovieBuiltSpace = spaceOf(space);
    const floors: ISpaceFloors = { available: [], later: [] };
    prepared.set(space, floors);
    const surfaces = surfacesBySpace.get(space);
    if (surfaces === undefined) return floors;
    const bounded: boolean = AutoMovieEngineBuiltEnvironment.spaceStatesVolume(
      record,
    );
    const contains = bounded && AutoMovieEngineBuiltEnvironment.prepareSpaceContainsPoint(record);
    const obstacles = obstaclesBySpace.get(space) ?? [];
    const serving = connectorsBySpace.get(space) ?? [];
    for (const entry of surfaces
      .sort((a: IAutoMovieBuiltSurface, b: IAutoMovieBuiltSurface): number =>
        AutoMovieEngineText.compareCodeUnits(a.surface.id, b.surface.id),
      )) {
      const surface: IAutoMovieSurface = entry.surface;
      const ground: (x: number, z: number) => number =
        readSurfaceGround.prepareSurfaceGround(surface);
      const floor: builtRouteFloor.IFloor = builtRouteFloor({
        space,
        surface,
        ground,
        flights: serving.flatMap(
          (route: IConnectorGeometry): IAutoMovieVector3[][] =>
            flights(route, ground),
        ),
        obstacles,
        radius: props.radius,
        headroom: contains
          ? (point: IAutoMovieVector3): boolean =>
              contains({
                x: point.x,
                y: ground(point.x, point.z) + props.height,
                z: point.z,
              })
          : (): boolean => true,
      });
      const availableFrom: number = surface.availableStart ?? -Infinity;
      if (availableFrom <= props.at) floors.available.push(floor);
      else floors.later.push({ floor, availableFrom });
    }
    return floors;
  };
}

/*
 * The plan footprints of one connector's route segments raised above a
 * surface: segments that climb more than a micrometre above the surface's
 * height at either end, each a rectangle as wide as the run's widest section
 * over it. A level passage at floor height, and a vertical lift shaft with no
 * plan length, cut nothing.
 */
function flights(
  { connector, lengths }: IConnectorGeometry,
  ground: (x: number, z: number) => number,
): IAutoMovieVector3[][] {
  const route: readonly IAutoMovieVector3[] = connector.route;
  const total: number = lengths[lengths.length - 1]!;
  const rings: IAutoMovieVector3[][] = [];
  for (let index: number = 1; index < route.length; ++index) {
    const a: IAutoMovieVector3 = route[index - 1]!;
    const b: IAutoMovieVector3 = route[index]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    const run: number = Math.hypot(dx, dz);
    if (run === 0) continue;
    const raised: boolean =
      a.y - ground(a.x, a.z) > RAISED ||
      b.y - ground(b.x, b.z) > RAISED;
    if (!raised) continue;
    const half: number =
      greatestWidth(
        connector,
        lengths[index - 1]! / total,
        lengths[index]! / total,
      ) / 2;
    const nx: number = (-dz / run) * half;
    const nz: number = (dx / run) * half;
    rings.push([
      { x: a.x - nx, y: 0, z: a.z - nz },
      { x: b.x - nx, y: 0, z: b.z - nz },
      { x: b.x + nx, y: 0, z: b.z + nz },
      { x: a.x + nx, y: 0, z: a.z + nz },
    ]);
  }
  return rings;
}

/*
 * Stand an end on the first floor of its space, in surface-id order, where the
 * disc fits under enough headroom.
 */
function placeEnd(
  floorsOf: (space: string) => ISpaceFloors,
  end: "from" | "to",
  given: IAutoMovieBuiltRoute.IEnd,
  props: IAutoMovieBuiltRoute.IProps,
): IPlacedEnd {
  const point: IAutoMovieVector3 = planPlan(given.point);
  const name: string = end === "from" ? "start" : "goal";
  const floors: ISpaceFloors = floorsOf(given.space);
  const holding: builtRouteFloor.IFloor[] = floors.available.filter(
    (floor: builtRouteFloor.IFloor): boolean =>
      builtRouteFloor.holds(floor, point),
  );
  if (holding.length === 0) {
    const later: ILaterFloor | null = earliest(floors.later, point);
    if (later !== null)
      return {
        success: false,
        type: "unavailable",
        end,
        space: given.space,
        surface: later.floor.surface.id,
        availableFrom: later.availableFrom,
        reason: `the ${name} (${metres(point.x)}, ${metres(point.z)}) in space "${given.space}" stands on surface "${later.floor.surface.id}", which is not available until second ${later.availableFrom}, after the planned second ${props.at}`,
        remedy: `plan the route at second ${later.availableFrom} or later, or move the ${name} onto a surface available at second ${props.at}`,
      };
    return {
      success: false,
      type: "off-floor",
      end,
      space: given.space,
      reason: `the ${name} (${metres(point.x)}, ${metres(point.z)}) lies on no walkable surface of space "${given.space}" or lies inside an obstacle or beneath a raised connector run`,
      remedy: `move the ${name} onto a walkable surface of "${given.space}" and off every obstacle and raised run, or list the surface it stands on among the environment's walkable ids`,
    };
  }
  const clear: builtRouteFloor.IFloor[] = holding.filter(
    (candidate: builtRouteFloor.IFloor): boolean =>
      builtRouteFloor.clear(candidate, point),
  );
  if (clear.length === 0) {
    const clearance: number = Math.max(
      ...holding.map(
        (candidate: builtRouteFloor.IFloor): number =>
          builtRouteFloor.nearest(candidate, point).distance,
      ),
    );
    return {
      success: false,
      type: "cramped",
      end,
      space: given.space,
      clearance,
      reason: `the ${name} (${metres(point.x)}, ${metres(point.z)}) in space "${given.space}" stands ${metres(clearance)} m from the nearest floor edge, hole or obstacle, inside the ${metres(props.radius)} m radius`,
      remedy: `move the ${name} at least ${metres(props.radius)} m from every floor edge, hole and obstacle, or plan with a smaller radius`,
    };
  }
  const floor: builtRouteFloor.IFloor | undefined = clear.find(
    (candidate: builtRouteFloor.IFloor): boolean => candidate.headroom(point),
  );
  if (floor !== undefined)
    return { success: true, node: {
        key: end,
        floor,
        point,
        stop: null,
        place: -1,
        floorGroup: -1,
        connectorGroup: -1,
      } };
  return {
    success: false,
    type: "low-headroom",
    end,
    space: given.space,
    reason: `the ${name} (${metres(point.x)}, ${metres(point.z)}) in space "${given.space}" stands where the space's volume does not reach ${metres(props.height)} m above the floor`,
    remedy: `move the ${name} under a higher part of "${given.space}", raise the space's volume, or plan for a shorter mover`,
  };
}

/*
 * The not-yet-available floor holding a plan point that opens first, ties
 * broken by surface id, or null when none holds it.
 */
function earliest(
  later: readonly ILaterFloor[],
  point: IAutoMovieVector3,
): ILaterFloor | null {
  let best: ILaterFloor | null = null;
  for (const candidate of later)
    if (
      builtRouteFloor.holds(candidate.floor, point) &&
      (best === null || candidate.availableFrom < best.availableFrom)
    )
      best = candidate;
  return best;
}

/*
 * The nodes of one connector's stops that land on clear floor, recording a
 * blocker for every stop that does not.
 */
function connectorNodes(
  geometry: IConnectorGeometry,
  floorsOf: (space: string) => ISpaceFloors,
  faults: IStopFault[],
): IRouteNode[] {
  const { connector, spaces, lengths }: IConnectorGeometry = geometry;
  const nodes: IRouteNode[] = [];
  spaces.forEach((space: string, index: number): void => {
    const at: number =
      index === 0
        ? 0
        : index === spaces.length - 1
          ? 1
          : connector.landings![index - 1]!.at;
    const point: IAutoMovieVector3 = routeAt(connector.route, lengths, at);
    const floors: ISpaceFloors = floorsOf(space);
    const holding: builtRouteFloor.IFloor[] = floors.available.filter(
      (floor: builtRouteFloor.IFloor): boolean =>
        builtRouteFloor.holds(floor, planPlan(point)),
    );
    if (holding.length === 0) {
      const later: ILaterFloor | null = earliest(floors.later, planPlan(point));
      faults.push({
        connector,
        blocker:
          later === null
            ? { type: "landing-off-floor", connector: connector.id, space }
            : {
                type: "unavailable-landing",
                connector: connector.id,
                space,
                surface: later.floor.surface.id,
                availableFrom: later.availableFrom,
              },
      });
      return;
    }
    let low: boolean = false;
    for (const floor of holding) {
      const stand: IAutoMovieVector3 | null = builtRouteFloor.approach(
        floor,
        planPlan(point),
      );
      if (stand === null) continue;
      if (!floor.headroom(stand)) {
        low = true;
        continue;
      }
      nodes.push({
        key: `${connector.id}#${index}`,
        floor,
        point: stand,
        stop: { connector, geometry, index, at, point },
        place: -1,
        floorGroup: -1,
        connectorGroup: -1,
      });
      return;
    }
    faults.push({
      connector,
      blocker: low
        ? { type: "low-landing", connector: connector.id, space }
        : { type: "cramped-landing", connector: connector.id, space },
    });
  });
  return nodes;
}

/*
 * Is the connector open at the planned second?
 */
function open(connector: IAutoMovieBuiltConnector, at: number): boolean {
  return (connector.availableFrom ?? -Infinity) <= at;
}

/*
 * May the run be travelled from one stop to another? A current state driven
 * `forward` runs only toward later stops and one driven `reverse` only toward
 * earlier ones; otherwise a one-way run goes forward and a two-way run either
 * way.
 */
function permits(
  connector: IAutoMovieBuiltConnector,
  from: number,
  to: number,
): boolean {
  const forward: boolean = to > from;
  const drive: IAutoMovieConnectorState["drive"] | null =
    currentDrive(connector);
  if (drive === "forward") return forward;
  if (drive === "reverse") return !forward;
  return forward || connector.bidirectional;
}

/*
 * The drive of the state the connector's operation currently stands in, or
 * null for a run with no operation.
 */
function currentDrive(
  connector: IAutoMovieBuiltConnector,
): IAutoMovieConnectorState["drive"] | null {
  const operation: IAutoMovieBuiltConnector["operation"] = connector.operation;
  if (operation === undefined) return null;
  return (
    operation.states.find(
      (state: IAutoMovieConnectorState): boolean =>
        state.id === operation.state,
    )?.drive ?? null
  );
}

/*
 * The route point at an arc-length fraction, the authored ends exactly.
 */
function routeAt(
  route: readonly IAutoMovieVector3[],
  lengths: readonly number[],
  at: number,
): IAutoMovieVector3 {
  if (at <= 0) return route[0]!;
  if (at >= 1) return route[route.length - 1]!;
  const target: number = at * lengths[lengths.length - 1]!;
  let index: number = 0;
  while (index + 2 < lengths.length && lengths[index + 1]! < target) ++index;
  const from: IAutoMovieVector3 = route[index]!;
  const to: IAutoMovieVector3 = route[index + 1]!;
  const span: number = lengths[index + 1]! - lengths[index]!;
  const t: number = span === 0 ? 0 : (target - lengths[index]!) / span;
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    z: from.z + (to.z - from.z) * t,
  };
}

/*
 * Arc length from the first route point to each point, metres.
 */
function cumulativeLengths(route: readonly IAutoMovieVector3[]): number[] {
  const lengths: number[] = [0];
  for (let index: number = 1; index < route.length; ++index)
    lengths.push(
      lengths[index - 1]! + spatialDistance(route[index - 1]!, route[index]!),
    );
  return lengths;
}

/*
 * The authored route between two stops of one connector, in travel order.
 */
function connectorSpan(from: IRouteStop, to: IRouteStop): IConnectorSpan {
  const route: readonly IAutoMovieVector3[] = from.connector.route;
  const lengths: readonly number[] = from.geometry.lengths;
  const total: number = lengths[lengths.length - 1]!;
  const start: number = from.at * total;
  const end: number = to.at * total;
  const inner: IAutoMovieVector3[] = route.filter(
    (_: IAutoMovieVector3, index: number): boolean =>
      Math.min(start, end) < lengths[index]! &&
      lengths[index]! < Math.max(start, end),
  );
  const least: IAutoMovieConnectorSectionAt = leastSection(
    from.connector,
    Math.min(from.at, to.at),
    Math.max(from.at, to.at),
  );
  return {
    points: [from.point, ...(start < end ? inner : inner.reverse()), to.point],
    length: Math.abs(end - start),
    width: least.width,
    clearHeight: least.clearHeight,
  };
}

/*
 * The sections of a connector between two route fractions: at both ends and
 * at every station strictly between. A varying section is linear between
 * stations, so its extremes over the interval are among these.
 */
function sectionsBetween(
  connector: IAutoMovieBuiltConnector,
  low: number,
  high: number,
): IAutoMovieConnectorSectionAt[] {
  const sections: IAutoMovieConnectorSectionAt[] = [low, high].map(
    (at: number): IAutoMovieConnectorSectionAt =>
      AutoMovieEngineBuiltEnvironment.connectorSection(connector, at) ?? {
        width: Infinity,
        clearHeight: Infinity,
      },
  );
  for (const section of connector.sections ?? [])
    if (low < section.at && section.at < high) sections.push(section);
  return sections;
}

/*
 * The least usable width and the least clear height of a connector between
 * two route fractions.
 */
function leastSection(
  connector: IAutoMovieBuiltConnector,
  low: number,
  high: number,
): IAutoMovieConnectorSectionAt {
  const sections: IAutoMovieConnectorSectionAt[] = sectionsBetween(
    connector,
    low,
    high,
  );
  return {
    width: Math.min(
      ...sections.map(
        (section: IAutoMovieConnectorSectionAt): number => section.width,
      ),
    ),
    clearHeight: Math.min(
      ...sections.map(
        (section: IAutoMovieConnectorSectionAt): number => section.clearHeight,
      ),
    ),
  };
}

/*
 * The greatest usable width of a connector between two route fractions.
 */
function greatestWidth(
  connector: IAutoMovieBuiltConnector,
  low: number,
  high: number,
): number {
  return Math.max(
    ...sectionsBetween(connector, low, high).map(
      (section: IAutoMovieConnectorSectionAt): number => section.width,
    ),
  );
}

/*
 * Simplify one stretch and raise it to world heights.
 */
function realizeLeg(
  leg: IRouteLeg,
  tolerance: number,
  radius: number,
): IAutoMovieBuiltRoute.ILeg {
  if (leg.type === "floor") {
    const floor: builtRouteFloor.IFloor = leg.floor;
    return {
      type: "floor",
      space: floor.space,
      surface: floor.surface.id,
      waypoints: distinct(
        builtRouteSimplify(
          leg.path,
          tolerance,
          (a: IAutoMovieVector3, b: IAutoMovieVector3): boolean =>
            builtRouteFloor.sweep(floor, a, b),
        ).map(
          (point: IAutoMovieVector3): IAutoMovieVector3 =>
            builtRouteFloor.lift(floor, point),
        ),
      ),
    };
  }
  const connector: IAutoMovieBuiltConnector = leg.from.stop!.connector;
  // Inside a connector the disc may drift sideways by the width it has to
  // spare, and no further, whatever tolerance the writer allows.
  const margin: number = leg.span.width / 2 - radius;
  return {
    type: "connector",
    connector: connector.id,
    kind: connector.kind,
    from: leg.from.floor.space,
    to: leg.to.floor.space,
    waypoints: builtRouteSimplify(
      distinct([
        builtRouteFloor.lift(leg.from.floor, leg.from.point),
        ...leg.span.points,
        builtRouteFloor.lift(leg.to.floor, leg.to.point),
      ]),
      Math.min(tolerance, margin),
      (): boolean => true,
    ),
  };
}

/*
 * Why no route exists: the spaces reached and what stops the route on their
 * frontier.
 */
function unreachable(
  environment: IAutoMovieBuiltEnvironment,
  props: IAutoMovieBuiltRoute.IProps,
  connectors: readonly IAutoMovieBuiltConnector[],
  nodes: readonly IRouteNode[],
  settled: readonly boolean[],
  goal: IRouteNode,
  faults: readonly IStopFault[],
): IAutoMovieBuiltRouteUnreachable {
  const radius: number = props.radius;
  const reachedSpace: boolean[] = environment.spaces.map((): boolean => false);
  const spaceAt = (space: string): number =>
    environment.spaces.findIndex(
      (candidate: IAutoMovieBuiltSpace): boolean => candidate.id === space,
    );
  for (const node of nodes)
    if (settled[node.place]) reachedSpace[spaceAt(node.floor.space)] = true;
  const reached = (space: string): boolean => reachedSpace[spaceAt(space)] === true;
  /*
   * Does the connector lead from a reached space to an unreached one?
   */
  function frontier(connector: IAutoMovieBuiltConnector): boolean {
    const stops: string[] = AutoMovieEngineBuiltEnvironment.connectorStops(
      connector,
    );
    return (
      stops.some((space: string): boolean => reached(space)) &&
      stops.some((space: string): boolean => !reached(space))
    );
  }
  /*
   * May the run be travelled from some reached stop to some unreached one?
   */
  function leadsOut(connector: IAutoMovieBuiltConnector): boolean {
    const stops: string[] = AutoMovieEngineBuiltEnvironment.connectorStops(
      connector,
    );
    return stops.some(
      (here: string, from: number): boolean =>
        reached(here) &&
        stops.some(
          (there: string, to: number): boolean =>
            !reached(there) && permits(connector, from, to),
        ),
    );
  }
  const blockers: IAutoMovieBuiltRoute.IBlocker[] = [];
  for (const connector of connectors) {
    if (!frontier(connector)) continue;
    const least: IAutoMovieConnectorSectionAt = leastSection(connector, 0, 1);
    if (least.width < 2 * radius)
      blockers.push({
        type: "narrow-connector",
        connector: connector.id,
        width: least.width,
      });
    if (least.clearHeight < props.height)
      blockers.push({
        type: "low-connector",
        connector: connector.id,
        clearHeight: least.clearHeight,
      });
    if (!open(connector, props.at))
      blockers.push({
        type: "closed-connector",
        connector: connector.id,
        availableFrom: connector.availableFrom!,
      });
    if (!leadsOut(connector))
      blockers.push({ type: "one-way-connector", connector: connector.id });
  }
  for (const fault of faults)
    if (frontier(fault.connector)) blockers.push(fault.blocker);
  for (const node of nodes)
    if (
      !settled[node.place] &&
      reached(node.floor.space) &&
      (node === goal || (node.stop !== null && frontier(node.stop.connector)))
    )
      blockers.push({ type: "floor-split", space: node.floor.space });
  for (const opening of environment.openings) {
    const boundary: IAutoMovieBuiltBoundary | undefined =
      environment.boundaries.find(
        (candidate: IAutoMovieBuiltBoundary): boolean =>
          candidate.id === opening.boundary,
      );
    if (boundary === undefined || boundary.spaces.length !== 2) continue;
    const a: string = boundary.spaces[0]!;
    const b: string = boundary.spaces[1]!;
    if (reached(a) === reached(b)) continue;
    if (
      connectors.some((connector: IAutoMovieBuiltConnector): boolean => {
        const stops: string[] = AutoMovieEngineBuiltEnvironment.connectorStops(connector);
        return stops.includes(a) && stops.includes(b);
      })
    )
      continue;
    blockers.push(
      reached(a)
        ? openingBlocker(opening, a, b)
        : openingBlocker(opening, b, a),
    );
  }
  const keyed: { key: string; blocker: IAutoMovieBuiltRoute.IBlocker }[] =
    blockers
      .map(
        (
          blocker: IAutoMovieBuiltRoute.IBlocker,
        ): { key: string; blocker: IAutoMovieBuiltRoute.IBlocker } => ({
          key: blockerKey(blocker),
          blocker,
        }),
      )
      .sort((a, b): number => AutoMovieEngineText.compareCodeUnits(a.key, b.key));
  // Of blockers sharing a key, the last listed stands.
  const sorted: IAutoMovieBuiltRoute.IBlocker[] = keyed
    .filter(
      (entry, index: number): boolean =>
        index === keyed.length - 1 || keyed[index + 1]!.key !== entry.key,
    )
    .map((entry): IAutoMovieBuiltRoute.IBlocker => entry.blocker);
  const spaces: string[] = environment.spaces
    .filter((_, place: number): boolean => reachedSpace[place]!)
    .map((space: IAutoMovieBuiltSpace): string => space.id)
    .sort(AutoMovieEngineText.compareCodeUnits);
  const remedies: string[] = sorted.map(
    (blocker: IAutoMovieBuiltRoute.IBlocker): string => remedy(blocker, props),
  );
  return {
    success: false,
    type: "unreachable",
    reached: spaces,
    blockers: sorted,
    reason: `no route keeps a ${metres(radius)} m radius clear at second ${props.at} from space "${props.from.space}" to space "${props.to.space}"; it reaches only ${spaces.map((space: string): string => `"${space}"`).join(", ")}`,
    remedy:
      remedies.length === 0
        ? `declare a connector from one of the reached spaces toward space "${props.to.space}"`
        : remedies.join("; "),
  };
}

function openingBlocker(
  opening: IAutoMovieBuiltOpening,
  from: string,
  to: string,
): IAutoMovieBuiltRouteOpeningWithoutConnector {
  return { type: "opening-without-connector", opening: opening.id, from, to };
}

/*
 * A blocker's sort and identity key: type, then the id it names, then space.
 */
function blockerKey(blocker: IAutoMovieBuiltRoute.IBlocker): string {
  switch (blocker.type) {
    case "narrow-connector":
    case "low-connector":
    case "closed-connector":
    case "one-way-connector":
      return `${blocker.type}\u0000${blocker.connector}`;
    case "landing-off-floor":
    case "cramped-landing":
    case "unavailable-landing":
    case "low-landing":
      return `${blocker.type}\u0000${blocker.connector}\u0000${blocker.space}`;
    case "floor-split":
      return `${blocker.type}\u0000${blocker.space}`;
    case "opening-without-connector":
      return `${blocker.type}\u0000${blocker.opening}`;
  }
}

/*
 * How to clear one blocker, as a sentence fragment.
 */
function remedy(
  blocker: IAutoMovieBuiltRoute.IBlocker,
  props: IAutoMovieBuiltRoute.IProps,
): string {
  const radius: number = props.radius;
  switch (blocker.type) {
    case "narrow-connector":
      return `widen connector "${blocker.connector}" to at least ${metres(2 * radius)} m (it is ${metres(blocker.width)} m)`;
    case "low-connector":
      return `raise connector "${blocker.connector}" to at least ${metres(props.height)} m clear (it is ${metres(blocker.clearHeight)} m), or plan for a shorter mover`;
    case "closed-connector":
      return `plan the route at second ${blocker.availableFrom} or later, when connector "${blocker.connector}" opens`;
    case "one-way-connector":
      return `let connector "${blocker.connector}" run out of the reached spaces, by its direction or its current operating state`;
    case "landing-off-floor":
      return `end connector "${blocker.connector}" on a walkable surface of space "${blocker.space}"`;
    case "cramped-landing":
      return `leave clear floor at least ${metres(radius)} m deep beside connector "${blocker.connector}" in space "${blocker.space}"`;
    case "unavailable-landing":
      return `plan the route at second ${blocker.availableFrom} or later, when surface "${blocker.surface}" beside connector "${blocker.connector}" becomes available`;
    case "low-landing":
      return `give space "${blocker.space}" at least ${metres(props.height)} m of headroom beside connector "${blocker.connector}", or plan for a shorter mover`;
    case "floor-split":
      return `open a way at least ${metres(2 * radius)} m wide across the floors of space "${blocker.space}", or move the obstacles that close it`;
    case "opening-without-connector":
      return `declare a passage connector through opening "${blocker.opening}" from space "${blocker.from}" to space "${blocker.to}"`;
  }
}

function planPlan(point: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: point.x, y: 0, z: point.z };
}

function planLength(path: readonly IAutoMovieVector3[]): number {
  let length: number = 0;
  for (let index: number = 1; index < path.length; ++index)
    length += Math.hypot(
      path[index]!.x - path[index - 1]!.x,
      path[index]!.z - path[index - 1]!.z,
    );
  return length;
}

function spatialDistance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
}

/*
 * Drop each point equal to the one before it.
 */
function distinct(points: readonly IAutoMovieVector3[]): IAutoMovieVector3[] {
  return points.filter(
    (point: IAutoMovieVector3, index: number): boolean =>
      index === 0 || !AutoMovieEngineVector3.equals(points[index - 1]!, point),
  );
}

/*
 * Metres for a message, rounded to the millimetre.
 */
function metres(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}
