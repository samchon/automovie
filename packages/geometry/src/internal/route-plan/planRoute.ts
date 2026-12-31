import type {
  IAutoMovieResult,
  IAutoMovieRouteError,
  IAutoMovieRoutePlan,
} from "@automovie/interface";

import { atan2Binary64, hypotBinary64, writeSineCosine } from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IIndexMinHeap } from "../priority-queue/IIndexMinHeap";
import { createIndexMinHeap } from "../priority-queue/createIndexMinHeap";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import { FINEST } from "./FINEST";
import type { IRouteBody } from "./IRouteBody";
import type { IRouteBreach } from "./IRouteBreach";
import type { IRouteGround } from "./IRouteGround";
import type { IRouteLeg } from "./IRouteLeg";
import type { IRoutePiece } from "./IRoutePiece";
import type { IRoutePose } from "./IRoutePose";
import type { IRouteRoom } from "./IRouteRoom";
import type { IRouteStand } from "./IRouteStand";
import { crossRouteBorders } from "./crossRouteBorders";
import { moveRoutePose } from "./moveRoutePose";
import { nearestRouteStand } from "./nearestRouteStand";
import { prepareRouteBody } from "./prepareRouteBody";
import { prepareRouteGround } from "./prepareRouteGround";
import { prepareRouteLegs } from "./prepareRouteLegs";
import { prepareRouteRoom } from "./prepareRouteRoom";
import { routeError } from "./routeError";
import { turnRouteCurves } from "./turnRouteCurves";

/**
 * Plan a way over the ground from one placement to another.
 *
 * The search is A* over places and headings. A node keeps the exact pose that its
 * moves reach and closes the cell around it, and from every node the shortest way
 * straight to the goal is tried once it is the cheapest that is left. The found way
 * is then shortened between its nodes, the farthest first. The order is fixed, so
 * one input has one answer. A search that ends at its greatest number of
 * placements gives the cheapest way straight to the goal from those that it reached.
 *
 * Where no way exists, the search goes on from every place that it reached, with each
 * limit open and in the order of the greatest excess so far. It ends with the way whose
 * worst place needs the least change, and that place is the answer.
 *
 * A refusal also holds the way to the placement nearest to the goal that the strict
 * search reached, with every limit held along it.
 *
 * A start or a goal where the body cannot stand is told, and the way is planned from or
 * to the nearest place where it can (`nearestRouteStand`), with the stated heading. There
 * is no way at all where no such place was found for the start.
 *
 * @param props A positive spacing, and a body with a shape, a contact and a course, none of which goes
 *   sideways on curves. `askRoute` sees to it.
 * @reference Dolgov, Thrun, Montemerlo and Diebel 2010, Path Planning for
 *   Autonomous Vehicles in Unknown Semi-structured Environments: exact poses in
 *   cells, and curves to the goal.
 */
export function planRoute(
  props: IAutoMovieRoutePlan.IProps,
): IAutoMovieResult<IAutoMovieRoutePlan.IRoute, IAutoMovieRouteError, IAutoMovieRoutePlan.IRoute | null> {
  const { at = 0, spacing, most, clearance = 0 } = props;
  const scene: readonly IAutoMovieRoutePlan.IStanding[] = props.scene.filter((
    { from, until },
  ) =>
    (from === undefined || from <= at) && (until === undefined || at < until));
  const { radius, courses: degrees } = props.body.turning;
  const courses: readonly number[] = degrees.map((course) =>
    near(course * DEG2RAD),
  );
  const ground: IRouteGround = prepareRouteGround(scene);
  const body: IRouteBody = prepareRouteBody(props.body, ground, spacing);
  const room: IRouteRoom = prepareRouteRoom(scene, body, props.body);
  /** Metres and radians that rounding leaves of nothing. It has room for a way a hundred times as far as the goal. */
  const rounding: number = weldDistance(
    Math.PI + body.reach + spacing + clearance +
      Math.max(...[props.from, props.to].flatMap(({ position: { x, y, z } }) => [Math.abs(x), Math.abs(y), Math.abs(z)])),
  );
  const legs = prepareRouteLegs(
    body,
    ground,
    room,
    clearance,
    spacing,
    props.body.gap,
    rounding,
  );

  const told: IAutoMovieRouteError[] = [];
  const departure: IRouteStand = body.settle(
    {
      x: props.from.position.x,
      z: props.from.position.z,
      heading: (props.from.heading ?? 0) * DEG2RAD,
    },
    props.from.position.y,
  );
  const unstarted: IRouteBreach | null = fault(departure);
  const begun: ReturnType<typeof nearestRouteStand> = unstarted === null
    ? { stand: departure, distance: 0 }
    : nearestTo(departure, [departure.pose.heading]);
  if (unstarted !== null) told.push(tell("start", departure, unstarted, begun));
  if (begun === null) return { success: false, value: null, errors: told };
  const start: IRouteStand = begun.stand;

  // A turn of one bin moves the farthest point by one spacing, and a curve of one
  // bin is as long as a straight move.
  const bins: number = body.round
    ? 1
    : 8 * Math.max(1, Math.ceil(2 * Math.PI * (radius > 0 ? radius / STRIDE : body.girth) / (8 * spacing)));
  const bin: number = 2 * Math.PI / bins;
  const moves: readonly IRoutePiece[] = body.round
    ? Array.from({ length: 8 }, (_, i) => ({
      course: near(i * Math.PI / 4 - start.pose.heading), length: spacing * (i % 2 ? Math.SQRT2 : 1), turn: 0,
    }))
    : [
      ...courses.flatMap((course) => [
        { course, length: STRIDE * spacing, turn: 0 },
        ...radius > 0 ? [bin, -bin].map((turn) => ({ course, length: radius * bin, turn })) : [],
      ]),
      ...radius > 0 ? [] : [bin, -bin].map((turn) => ({ course: 0, length: 0, turn })),
    ];
  const singleMoves: readonly (readonly IRoutePiece[])[] = moves.map((move) => [
    move,
  ]);

  const facing: number | null = props.to.heading === undefined
    ? null
    : props.to.heading * DEG2RAD;
  const stated: IRouteStand = body.settle(
    { x: props.to.position.x, z: props.to.position.z, heading: facing ?? 0 },
    props.to.position.y,
  );
  // A free heading is judged by the ways that arrive.
  const unreached: IRouteBreach | null = facing === null && !body.round
    ? bare(stated)
    : fault(stated);
  const ended: ReturnType<typeof nearestRouteStand> = unreached === null
    ? { stand: stated, distance: 0 }
    : nearestTo(
        stated,
        facing === null && !body.round
          ? Array.from({ length: bins }, (_, i) => i * bin)
          : [stated.pose.heading],
      );
  if (unreached !== null) told.push(tell("goal", stated, unreached, ended));
  const arrival: IRouteStand = ended === null ? stated : ended.stand;
  const goal: IAim = { x: arrival.pose.x, z: arrival.pose.z, heading: facing };
  let heuristicBuilt: boolean = false;
  let heuristic2d: IHeuristic2D | null = null;
  function readHeuristic2D(): IHeuristic2D | null {
    if (!heuristicBuilt) {
      heuristicBuilt = true;
      heuristic2d = ended === null
        ? null
        : buildHeuristic2D(
            scene,
            props.body,
            start,
            arrival,
            spacing,
            clearance,
            rounding,
          );
    }
    return heuristic2d;
  }

  const strict: ISearch = search(null);
  if (strict.end !== null) {
    const value: IAutoMovieRoutePlan.IRoute = routeOf(
      strict.end,
      strict.nodes,
      goal,
    );
    return told.length > 0
      ? { success: false, value, errors: told }
      : { success: true, value };
  }
  const { pose: stop } = strict.nearest.stand;
  const reached: IAutoMovieRoutePlan.IRoute = routeOf(
    strict.nearest,
    strict.nodes,
    { ...stop, heading: body.round ? null : stop.heading },
  );
  if (ended === null) return { success: false, value: reached, errors: told };
  if (!strict.whole)
    return refuse("unfinished", strict.nearest.stand, null, reached);
  const open: ISearch = search(strict);
  if (open.end !== null)
    return refuse("blocked", open.end.stand, narrowest(open.end, open.nodes), reached);
  return refuse(
    "blocked",
    open.nearest.stand,
    open.whole
      ? {
          limit: "gap",
          excess: Infinity,
          measured: null,
          bound: props.body.gap,
          solid: null,
          pose: open.nearest.stand.pose,
        }
      : null,
    reached,
  );

  /**
   * @param exhausted The strict search that found no way and ended by itself. The open
   *   search goes on from its places. Nothing on them is over a limit, so an open search
   *   from the start would close the same cells first. What is left there are the moves
   *   that a limit stopped and the ways straight to the goal.
   */
  function search(exhausted: ISearch | null): ISearch {
    const relaxed: boolean = exhausted !== null;
    const nodes: INode[] = exhausted === null
      ? [
          {
            stand: start,
            from: -1,
            pieces: [],
            cost: 0,
            breach: null,
            goal: false,
          },
        ]
      : [...exhausted.nodes];
    const strictQueue: IIndexMinHeap | null = relaxed
      ? null
      : createIndexMinHeap();
    const relaxedQueue: IPairMinHeap | null = relaxed
      ? createPairMinHeap()
      : null;
    const closed: Set<number | string> = new Set(exhausted?.closed);
    const walked: IWalked[] = [];
    let nearest: INode = exhausted === null ? nodes[0]! : exhausted.nearest;
    let shortest: number = off(nearest.stand);
    /** A later way must beat the first queued goal, which wins ties by index. */
    let limit: number | undefined = relaxed ? Infinity : undefined;
    /** Whether the search goes on from no further placement. */
    let full: boolean = false;
    if (exhausted === null) strictQueue!.push(0, 0);
    else {
      // A way straight to the goal sets the excess that every other move has to beat.
      for (const { index } of exhausted.walked) {
        const node: INode = nodes[index]!;
        extend(node, index, aim(node.stand.pose, goal), true);
      }
      for (const { index, stopped } of exhausted.walked)
        for (const m of stopped)
          extend(nodes[index]!, index, singleMoves[m]!, false);
    }
    while ((relaxed ? relaxedQueue!.size() : strictQueue!.size()) > 0) {
      const index: number = relaxed ? relaxedQueue!.pop() : strictQueue!.pop();
      const node: INode = nodes[index]!;
      if (node.goal === "untried") {
        const stand: IRouteStand | null = arrive(node);
        if (stand !== null)
          return { end: { ...node, stand }, nodes, nearest, whole: !full, closed, walked };
        continue;
      }
      if (node.goal)
        return { end: node, nodes, nearest, whole: true, closed, walked };
      if (full) continue;
      if (
        relaxed &&
        (node.breach === null ? 0 : node.breach.excess) >= (limit ?? Infinity)
      )
        continue;
      const { pose } = node.stand;
      const cell: number | string = cellOf(node.stand);
      if (closed.has(cell)) continue;
      // An open search promises the least change, which only its order proves.
      if (closed.size === most) {
        if (relaxed)
          return { end: null, nodes, nearest, whole: false, closed, walked };
        full = true;
        continue;
      }
      closed.add(cell);
      const distOff: number = off(node.stand);
      if (distOff < shortest) {
        nearest = node;
        shortest = distOff;
      }
      if (ended !== null) {
        if (relaxed) {
          const pieces: readonly IRoutePiece[] = aim(pose, goal);
          extend(node, index, pieces, true);
        } else {
          const pieces: readonly IRoutePiece[] = aim(pose, goal);
          // Its cost alone gives its turn, so only a way that would win is tried.
          const cost: number = node.cost + costOf(pieces);
          const direct: INode = {
            stand: node.stand,
            from: index,
            pieces,
            cost,
            breach: null,
            goal: "untried",
          };
          // The first goal wins ties over every neighbour. If none can
          // precede it, try it before building the 2D heuristic or doing neighbour queries.
          if (index === 0 && firstGoalWins(cost)) {
            const stand: IRouteStand | null = arrive(direct);
            if (stand !== null)
              return { end: { ...direct, stand }, nodes, nearest, whole: true, closed, walked };
          } else {
            const h2dMap: IHeuristic2D | null = readHeuristic2D();
            if (h2dMap === null || h2dMap.lower(pose.x, pose.z) !== Infinity) {
              nodes.push(direct);
              strictQueue!.push(cost, nodes.length - 1);
            }
          }
        }
      }
      const stopped: number[] | null = relaxed ? null : [];
      for (let m: number = 0; m < moves.length; ++m)
        if (!extend(node, index, singleMoves[m]!, false)) stopped?.push(m);
      if (stopped !== null) walked.push({ index, stopped });
    }
    return { end: null, nodes, nearest, whole: !full, closed, walked };

    function firstGoalWins(cost: number): boolean {
      // A successful leg ends at share one. Use the same binary64 sum as
      // the queue, omitting only nonnegative additions to its heuristic.
      for (const move of moves) {
        const step: number = move.length + body.girth * Math.abs(move.turn);
        if (cost <= step) continue;
        const to: IRoutePose = moveRoutePose(start.pose, move);
        if (cost > step + horizontalDistance(goal, to))
          return false;
      }
      return true;
    }

    /** Go an untried way to the goal, or null where it is closed. */
    function arrive({ stand: from, pieces }: INode): IRouteStand | null {
      let stand: IRouteStand = from;
      for (const piece of pieces) {
        const leg: IRouteLeg | null = legs(stand, piece);
        if (leg === null) return null;
        stand = leg.to;
      }
      return level(stand, arrival) ? stand : null;
    }

    /**
     * Whether a move ends in a closed cell, as far as its pose alone tells it. The first contact
     * stays on its ground where it crosses no border, so neither the ground nor a solid is read.
     */
    function leadsBack({ pose, feet }: IRouteStand, move: IRoutePiece): boolean {
      return closed.has(cellAt(moveRoutePose(pose, move), feet[0]!.ground)) &&
        crossRouteBorders(ground, pose, move, feet.slice(0, 1), FINEST * spacing).length === 0;
    }

    /** Queue what pieces reach from a node, and tell whether every piece could be gone. */
    function extend(
      node: INode,
      index: number,
      pieces: readonly IRoutePiece[],
      arrives: boolean,
    ): boolean {
      let { stand, breach } = node;
      if (!arrives && leadsBack(stand, pieces[0]!)) return true;
      for (const piece of pieces) {
        const floor: number = relaxed && breach !== null ? breach.excess : 0;
        const leg: IRouteLeg | null = legs(stand, piece, limit, true, floor);
        if (leg === null) return false;
        stand = leg.to;
        if (
          leg.breach !== null &&
          (breach === null ||
          leg.breach.excess > breach.excess)
        )
          breach = leg.breach;
      }
      if (arrives) {
        if (!level(stand, arrival)) return true;
      } else if (closed.has(cellOf(stand))) return true;
      const excess: number = breach === null ? 0 : breach.excess;
      if (relaxed && excess >= (limit ?? Infinity)) return true;
      const cost: number = node.cost + costOf(pieces);
      if (arrives && relaxed) limit = excess;
      nodes.push({ stand, from: index, pieces, cost, breach, goal: arrives });
      if (relaxed) {
        relaxedQueue!.push(
          excess,
          arrives ? -Infinity : cost + ahead(stand, false),
          nodes.length - 1,
        );
      } else {
        strictQueue!.push(
          cost + (arrives ? 0 : ahead(stand, true)),
          nodes.length - 1,
        );
      }
      return true;
    }
  }

  /** Metres from a stand to the goal, on another storey too. */
  function off(stand: IRouteStand): number {
    return hypotBinary64(away(stand), arrival.y - stand.y);
  }

  /** Metres on the plan from a stand to the goal. */
  function away({ pose }: IRouteStand): number {
    return horizontalDistance(goal, pose);
  }

  /**
   * The least cost that any way from a stand to the goal can have: the straight
   * distance (or conservative 2D obstacle-aware distance in strict search), or the
   * shortest curves of a body that only goes one way, and the turning between both
   * headings.
   */
  function ahead(stand: IRouteStand, use2d: boolean): number {
    const { heading } = goal;
    let planWay: number = away(stand);
    const h2dMap: IHeuristic2D | null = use2d ? readHeuristic2D() : null;
    if (h2dMap !== null) {
      const h2d: number = h2dMap.lower(stand.pose.x, stand.pose.z);
      if (h2d < Infinity && h2d > planWay) planWay = h2d;
    }
    if (body.round || heading === null) return planWay;
    const way: number = radius > 0 && courses.length === 1
      ? Math.max(
          planWay,
          turnRouteCurves(stand.pose, { x: goal.x, z: goal.z, heading }, radius, courses[0]!)
            .reduce((sum, { length }) => sum + length, 0),
        )
      : planWay;
    return way + body.girth * Math.abs(near(heading - stand.pose.heading));
  }

  /** Name the cell of a stand by a whole number, or by text where a number has no room for it. */
  function cellOf({ pose, feet }: IRouteStand): number | string {
    return cellAt(pose, feet[0]!.ground);
  }

  /** @param under Number of the ground under the first contact. */
  function cellAt(
    { x, z, heading }: IRoutePose,
    under: number,
  ): number | string {
    const column: number = Math.round((x - start.pose.x) / spacing);
    const row: number = Math.round((z - start.pose.z) / spacing);
    const turnedRaw: number = Math.round((heading - start.pose.heading) / bin) %
      bins;
    const turned: number = turnedRaw < 0 ? turnedRaw + bins : turnedRaw;
    if (
      column < -32768 || column > 32767 ||
      row < -32768 || row > 32767 ||
      bins > 4096 ||
      under < -1 || under > 510
    )
      return `${column},${row},${turned},${under}`;
    return ((((under +
      1) * 4096 +
      turned) * 65536 +
      (row +
      32768)) *
      65536) +
      (column +
      32768);
  }

  /** Find the cheapest way from a pose to another without looking at the scene. */
  function aim(from: IRoutePose, to: IAim): readonly IRoutePiece[] {
    const x: number = to.x - from.x, z: number = to.z - from.z;
    const length: number = hypotBinary64(x, z);
    const bearing: number = atan2Binary64(x, z);
    if (body.round)
      return length > 0 ? [{ course: near(bearing - from.heading), length, turn: 0 }] : [];
    let best: readonly IRoutePiece[] = [];
    let least: number = Infinity;
    for (const course of courses) {
      const facing: number = length > 0 ? bearing - course : from.heading;
      const pieces: readonly IRoutePiece[] = radius > 0
        ? turnRouteCurves(from, { x: to.x, z: to.z, heading: to.heading ?? facing }, radius, course)
        : [
          { course: 0, length: 0, turn: near(facing - from.heading) },
          { course, length, turn: 0 },
          { course: 0, length: 0, turn: to.heading === null ? 0 : near(to.heading - facing) },
        ].filter((piece) => piece.length > 0 || Math.abs(piece.turn) > rounding);
      const cost: number = costOf(pieces);
      if (cost >= least) continue;
      least = cost;
      best = pieces;
    }
    return best;
  }

  function costOf(pieces: readonly IRoutePiece[]): number {
    return pieces.reduce(
      (sum, { length, turn }) => sum + length + body.girth * Math.abs(turn),
      0,
    );
  }

  /** Try pieces one after another. */
  function follow(
    stand: IRouteStand,
    pieces: readonly IRoutePiece[],
  ): ITried[] | null {
    const tried: ITried[] = [];
    for (const piece of pieces) {
      const from: IRouteStand = tried.length
        ? tried[tried.length - 1]!.leg.to
        : stand;
      const leg: IRouteLeg | null = legs(from, piece, undefined, false);
      if (leg === null) return null;
      tried.push({ piece, from, leg });
    }
    return tried;
  }

  /** Whether two stands at one place are on one storey. */
  function level(a: IRouteStand, b: IRouteStand): boolean {
    return Math.abs(a.y - b.y) <= Math.max(props.body.step, spacing);
  }

  /** List the pieces from the start to a node. */
  function piecesTo(
    end: INode,
    nodes: readonly INode[],
  ): readonly IRoutePiece[] {
    const nodesBack: INode[] = [];
    for (let node: INode = end; node.from >= 0; node = nodes[node.from]!)
      nodesBack.push(node);
    return nodesBack.reverse().flatMap((node) => node.pieces);
  }

  /** Read a way that breaks limits at every finest interval, and return its worst place. */
  function narrowest(end: INode, nodes: readonly INode[]): IRouteBreach | null {
    let stand: IRouteStand = start;
    let worst: IRouteBreach | null = end.breach;
    for (const { course, length, turn } of piecesTo(end, nodes)) {
      const count: number = Math.max(
        1,
        Math.ceil((length + body.girth * Math.abs(turn)) / (FINEST * spacing)),
      );
      for (let i: number = 0; i < count; ++i) {
        const leg: IRouteLeg | null = legs(
          stand,
          { course, length: length / count, turn: turn / count },
          Infinity,
          false,
        );
        // Closer readings can find ground missing that the wider ones passed.
        if (leg === null) return worst;
        stand = leg.to;
        if (
          leg.breach !== null &&
          (worst === null ||
          leg.breach.excess > worst.excess)
        )
          worst = leg.breach;
      }
    }
    return worst;
  }

  /** @param last Where the way ends, with the heading that it has to have there. */
  function routeOf(
    end: INode,
    nodes: readonly INode[],
    last: IAim,
  ): IAutoMovieRoutePlan.IRoute {
    const found: readonly ITried[] = follow(start, piecesTo(end, nodes))!;
    // A direct goal already uses aim(start, last), the first shortcut.
    // A single move also has no intervening node to remove.
    const way: readonly ITried[] = found.length <= 1 || (end.goal && end.from === 0)
      ? found
      : shorten(found, last) ?? found;
    const route: IAutoMovieRoutePlan.IPiece[] = body.round
      ? face(way, last.heading)
      : way.map(({ piece, from, leg }) => ({
          from: placeOf(from),
          to: placeOf(leg.to),
          course: piece.course * RAD2DEG,
          length: piece.length,
          turn: piece.turn * RAD2DEG,
        }));
    return {
      pieces: route,
      length: route.reduce((sum, piece) => sum + piece.length, 0),
      clearance: way.reduce(
        (least, { leg }) => Math.min(least, leg.room),
        room.read(start, clearance + spacing).room,
      ),
    };
  }

  /** Join the farthest nodes that a cheaper or equal way joins, or null where rounding closes the rest. */
  function shorten(
    found: readonly ITried[],
    last: IAim,
  ): readonly ITried[] | null {
    const way: ITried[] = [];
    let at: number = 0;
    while (at < found.length) {
      const from: IRouteStand = way.length
        ? way[way.length - 1]!.leg.to
        : start;
      let next: readonly ITried[] | null = null;
      let to: number = found.length;
      for (; to > at + 1 && next === null; --to) {
        const target: IRouteStand = found[to - 1]!.leg.to;
        const pieces: readonly IRoutePiece[] = aim(
          from.pose,
          to === found.length ? last : target.pose,
        );
        const old: number = costOf(
          found.slice(at, to).map(({ piece }) => piece),
        );
        if (costOf(pieces) > old + rounding) continue;
        const tried: readonly ITried[] | null = follow(from, pieces);
        if (
          tried !== null &&
          (tried.length === 0 ||
          level(tried[tried.length - 1]!.leg.to, target))
        )
          next = tried;
      }
      // The loop has counted one below the node that it reached.
      at = next === null ? at + 1 : to + 1;
      next ??= follow(from, [found[at - 1]!.piece]);
      if (next === null) return null;
      way.push(...next);
    }
    return way;
  }

  /** Turn a round body on the spot so that it goes by its first course. */
  function face(
    way: readonly ITried[],
    last: number | null,
  ): IAutoMovieRoutePlan.IPiece[] {
    const course: number = courses[0]!;
    const route: IAutoMovieRoutePlan.IPiece[] = [];
    let heading: number = start.pose.heading;
    // A round body's contacts lie on its axis. A change of heading
    // leaves the ground and lean unchanged.
    const yaw: Float64Array = Float64Array.of(start.placed[4]!, start.placed[6]!);
    for (const { piece, from, leg } of way) {
      turn(from, from.pose.heading + piece.course - course);
      route.push({
        from: faced(from),
        to: faced(leg.to),
        course: course * RAD2DEG,
        length: piece.length,
        turn: 0,
      });
    }
    if (last !== null)
      turn(way.length ? way[way.length - 1]!.leg.to : start, last);
    return route;

    function turn(stand: IRouteStand, to: number): void {
      const angle: number = near(to - heading);
      if (Math.abs(angle) <= rounding) return;
      const from: IAutoMovieRoutePlan.IPlace = faced(stand);
      heading += angle;
      writeSineCosine(heading / 2, yaw, 0);
      route.push({
        from,
        to: faced(stand),
        course: 0,
        length: 0,
        turn: angle * RAD2DEG,
      });
    }
    function faced({ pose, y }: IRouteStand): IAutoMovieRoutePlan.IPlace {
      return {
        position: { x: pose.x, y, z: pose.z },
        rotation: { x: 0, y: yaw[0]!, z: 0, w: yaw[1]! },
        heading: degreesOf(heading),
      };
    }
  }

  function refuse(
    kind: "blocked" | "unfinished", stand: IRouteStand, breach: IRouteBreach | null,
    reached: IAutoMovieRoutePlan.IRoute,
  ): IAutoMovieResult.IFailure<IAutoMovieRoutePlan.IRoute, IAutoMovieRouteError> {
    const at: IRouteStand = breach === null || breach.pose === stand.pose
      ? stand
      : body.settle(breach.pose, stand.y);
    return {
      success: false,
      value: reached,
      errors: [...told, routeError(kind, placeOf(at), breach, most)],
    };
  }

  /** Name a start or a goal where the body cannot stand, and the place that is taken for it. */
  function tell(
    kind: "start" | "goal", stand: IRouteStand, breach: IRouteBreach,
    taken: ReturnType<typeof nearestRouteStand>,
  ): IAutoMovieRouteError {
    return routeError(
      kind,
      placeOf(stand),
      breach,
      most,
      taken && { place: placeOf(taken.stand), distance: taken.distance },
    );
  }

  /** The nearest place at which the body stands with one of some headings. */
  function nearestTo(
    asked: IRouteStand,
    headings: readonly number[],
  ): ReturnType<typeof nearestRouteStand> {
    return nearestRouteStand({
      scene,
      contacts: props.body.contacts,
      asked,
      spacing,
      most,
      stand: (x, z) => {
        for (const heading of headings) {
          const found: IRouteStand = body.settle({ x, z, heading }, asked.y);
          if (fault(found) === null) return found;
        }
        return null;
      },
    });
  }

  /** What a body misses where it stands. */
  function fault(stand: IRouteStand): IRouteBreach | null {
    if (stand.breach !== null && stand.breach.excess > rounding)
      return stand.breach;
    return room.read(stand, clearance).room < clearance - rounding
      ? room.miss(stand, clearance)
      : null;
  }

  /** What is missed by a goal whose heading is free: the ground at its origin. */
  function bare({ pose, y }: IRouteStand): IRouteBreach | null {
    return ground.foot(pose.x, pose.z, y, 0) === null
      ? {
          limit: "gap",
          excess: Infinity,
          measured: null,
          bound: props.body.gap,
          solid: null,
          pose,
        }
      : null;
  }
}

/** Length of a move over its spacing. It leaves its cell in every direction. */
const STRIDE: number = 1.5;

interface IAim extends Omit<IRoutePose, "heading"> {
  readonly heading: number | null;
}

interface INode {
  /** Where the body stands, or where an untried way starts. */
  readonly stand: IRouteStand;
  /** Index of the node before it, -1 at the start. */
  readonly from: number;
  readonly pieces: readonly IRoutePiece[];
  /** Way so far with the turning, metres. */
  readonly cost: number;
  readonly breach: IRouteBreach | null;
  /** Whether it arrives, or is a way to the goal that nobody has tried yet. */
  readonly goal: boolean | "untried";
}

interface ISearch {
  readonly end: INode | null;
  readonly nodes: readonly INode[];
  readonly nearest: INode;
  /** Whether it ended by itself, and not at its greatest number of places. */
  readonly whole: boolean;
  readonly closed: ReadonlySet<number | string>;
  /** The nodes from which a strict search went on, in its order. */
  readonly walked: readonly IWalked[];
}

interface IWalked {
  readonly index: number;
  /** Ordinals of the moves that a limit stopped. */
  readonly stopped: readonly number[];
}

interface ITried {
  readonly piece: IRoutePiece;
  readonly from: IRouteStand;
  readonly leg: IRouteLeg;
}

function placeOf({ pose, y, placed }: IRouteStand): IAutoMovieRoutePlan.IPlace {
  return {
    position: { x: pose.x, y, z: pose.z },
    rotation: { x: placed[3]!, y: placed[4]!, z: placed[5]!, w: placed[6]! },
    heading: degreesOf(pose.heading),
  };
}

function degreesOf(heading: number): number {
  return ((heading * RAD2DEG) % 360 + 360) % 360;
}

/** The turn within half a circle to either side, and half a circle as positive. */
function near(angle: number): number {
  return angle - 2 * Math.PI * Math.ceil(angle / (2 * Math.PI) - 0.5);
}

/** Worst-case ratio of 8-connected octile grid distance to Euclidean distance (at 22.5 deg). */
const OCTILE_RATIO: number = Math.sqrt(4 - 2 * Math.SQRT2);

/** Maximum cells allowed for the 2D holonomic-with-obstacles heuristic grid. */
const MAX_HEURISTIC_CELLS: number = 65_536;

interface IHeuristic2D {
  lower(x: number, z: number): number;
}

/**
 * Build a conservative admissible 2D holonomic-with-obstacles lower bound from the
 * arrival cell backwards over level constant-height scenes (Dolgov et al. 2010).
 */
function buildHeuristic2D(
  scene: readonly IAutoMovieRoutePlan.IStanding[],
  bodyProps: IAutoMovieRoutePlan.IBody,
  start: IRouteStand,
  arrival: IRouteStand,
  spacing: number,
  clearance: number,
  rounding: number,
): IHeuristic2D | null {
  let levelY: number | null = null;
  let minX: number = Infinity, maxX: number = -Infinity;
  let minZ: number = Infinity, maxZ: number = -Infinity;
  const groundBoxes: number[] = [];
  for (let i: number = 0; i < scene.length; ++i) {
    const item = scene[i]!;
    if (item.geometry.kind !== "ground") continue;
    if (item.geometry.rule.kind !== "constant") return null;
    const h: number = item.geometry.rule.value;
    if (levelY === null) levelY = h;
    else if (levelY !== h) return null;
    const { boundary } = item.geometry;
    let gx0: number = Infinity, gx1: number = -Infinity;
    let gz0: number = Infinity, gz1: number = -Infinity;
    for (let j: number = 0; j < boundary.length; ++j) {
      const p = boundary[j]!;
      if (p.x < gx0) gx0 = p.x;
      if (p.x > gx1) gx1 = p.x;
      if (p.z < gz0) gz0 = p.z;
      if (p.z > gz1) gz1 = p.z;
    }
    if (gx0 < minX) minX = gx0;
    if (gx1 > maxX) maxX = gx1;
    if (gz0 < minZ) minZ = gz0;
    if (gz1 > maxZ) maxZ = gz1;
    groundBoxes.push(gx0, gz0, gx1, gz1);
  }
  if (levelY === null || start.y !== levelY || arrival.y !== levelY)
    return null;

  let contactArm: number = 0;
  for (let i: number = 0; i < bodyProps.contacts.length; ++i) {
    const c = bodyProps.contacts[i]!;
    const arm: number = hypotBinary64(c.x, c.z);
    if (arm > contactArm) contactArm = arm;
  }
  let rInscribed: number = 0;
  let yDisk: number = levelY;
  for (let i: number = 0; i < bodyProps.shapes.length; ++i) {
    const s = bodyProps.shapes[i]!;
    const { position, rotation } = s.transform;
    if (position.x !== 0 || position.z !== 0) continue;
    if (s.kind !== "sphere" && (rotation.x !== 0 || rotation.z !== 0)) continue;
    let r: number = 0;
    if (s.kind === "sphere" || s.kind === "capsule") r = s.radius;
    else if (s.kind === "box") r = Math.min(s.halfExtents.x, s.halfExtents.z);
    if (r > rInscribed) {
      rInscribed = r;
      yDisk = levelY + position.y;
    }
  }

  const halfDiag: number = spacing * Math.SQRT2 * 0.5;
  const pad: number = contactArm + bodyProps.gap + halfDiag + spacing;
  const originX: number = start.pose.x;
  const originZ: number = start.pose.z;
  const goalCol: number = Math.round((arrival.pose.x - originX) / spacing);
  const goalRow: number = Math.round((arrival.pose.z - originZ) / spacing);
  const minCol: number = Math.min(
    0,
    goalCol,
    Math.floor((minX - pad - originX) / spacing),
  );
  const maxCol: number = Math.max(
    0,
    goalCol,
    Math.ceil((maxX + pad - originX) / spacing),
  );
  const minRow: number = Math.min(
    0,
    goalRow,
    Math.floor((minZ - pad - originZ) / spacing),
  );
  const maxRow: number = Math.max(
    0,
    goalRow,
    Math.ceil((maxZ + pad - originZ) / spacing),
  );
  const cols: number = maxCol - minCol + 1;
  const rows: number = maxRow - minRow + 1;
  const total: number = cols * rows;
  if (cols <= 0 || rows <= 0 || total > MAX_HEURISTIC_CELLS) return null;

  const wallBoxes: number[] = [];
  const blockRadius: number = rInscribed + clearance - halfDiag - rounding;
  if (rInscribed > 0 && blockRadius > 0) {
    for (let i: number = 0; i < scene.length; ++i) {
      const item = scene[i]!;
      if (item.geometry.kind !== "box") continue;
      const q = item.frame.rotation;
      if (q.x !== 0 || q.z !== 0 || (q.y !== 0 && q.w !== 0)) continue;
      if (item.bounds.max.y - levelY <= bodyProps.step) continue;
      // Derive wall extents strictly from exact narrow-phase frame + halfExtents,
      // never from conservatively inflated broad-phase `item.bounds`.
      const pos = item.frame.position;
      const half = item.geometry.halfExtents;
      const minY: number = pos.y - half.y;
      const maxY: number = pos.y + half.y;
      if (maxY - levelY <= bodyProps.step) continue;
      if (minY >= yDisk || maxY <= yDisk) continue;
      wallBoxes.push(
        pos.x - half.x,
        pos.z - half.z,
        pos.x + half.x,
        pos.z + half.z,
      );
    }
  }
  if (wallBoxes.length === 0) return null;

  const blocked: Uint8Array = new Uint8Array(total);
  blocked.fill(1);
  const groundMargin: number = contactArm + bodyProps.gap + halfDiag;
  for (let g: number = 0; g < groundBoxes.length; g += 4) {
    const gx0: number = groundBoxes[g]! - groundMargin;
    const gz0: number = groundBoxes[g + 1]! - groundMargin;
    const gx1: number = groundBoxes[g + 2]! + groundMargin;
    const gz1: number = groundBoxes[g + 3]! + groundMargin;
    const r0: number = Math.max(
      0,
      Math.floor((gz0 - originZ) / spacing) - minRow - 1,
    );
    const r1: number = Math.min(
      rows - 1,
      Math.ceil((gz1 - originZ) / spacing) - minRow + 1,
    );
    const c0: number = Math.max(
      0,
      Math.floor((gx0 - originX) / spacing) - minCol - 1,
    );
    const c1: number = Math.min(
      cols - 1,
      Math.ceil((gx1 - originX) / spacing) - minCol + 1,
    );
    for (let r: number = r0; r <= r1; ++r) {
      const cz: number = originZ + (minRow + r) * spacing;
      if (cz < gz0 || cz > gz1) continue;
      const rowOff: number = r * cols;
      for (let c: number = c0; c <= c1; ++c) {
        const cx: number = originX + (minCol + c) * spacing;
        if (cx >= gx0 && cx <= gx1) blocked[rowOff + c] = 0;
      }
    }
  }
  const blockRadiusSq: number = blockRadius * blockRadius;
  for (let w: number = 0; w < wallBoxes.length; w += 4) {
    const wx0: number = wallBoxes[w]!;
    const wz0: number = wallBoxes[w + 1]!;
    const wx1: number = wallBoxes[w + 2]!;
    const wz1: number = wallBoxes[w + 3]!;
    const r0: number = Math.max(
      0,
      Math.floor((wz0 - blockRadius - originZ) / spacing) - minRow - 1,
    );
    const r1: number = Math.min(
      rows - 1,
      Math.ceil((wz1 + blockRadius - originZ) / spacing) - minRow + 1,
    );
    const c0: number = Math.max(
      0,
      Math.floor((wx0 - blockRadius - originX) / spacing) - minCol - 1,
    );
    const c1: number = Math.min(
      cols - 1,
      Math.ceil((wx1 + blockRadius - originX) / spacing) - minCol + 1,
    );
    for (let r: number = r0; r <= r1; ++r) {
      const cz: number = originZ + (minRow + r) * spacing;
      const dz: number = cz < wz0 ? wz0 - cz : cz > wz1 ? cz - wz1 : 0;
      const dz2: number = dz * dz;
      if (dz2 >= blockRadiusSq) continue;
      const rowOff: number = r * cols;
      for (let c: number = c0; c <= c1; ++c) {
        if (blocked[rowOff + c] !== 0) continue;
        const cx: number = originX + (minCol + c) * spacing;
        const dx: number = cx < wx0 ? wx0 - cx : cx > wx1 ? cx - wx1 : 0;
        if (dx * dx + dz2 < blockRadiusSq) blocked[rowOff + c] = 1;
      }
    }
  }
  const startIdx: number = (0 - minRow) * cols + (0 - minCol);
  const goalIdx: number = (goalRow - minRow) * cols + (goalCol - minCol);
  blocked[startIdx] = 0;
  blocked[goalIdx] = 0;

  const dist: Float64Array = new Float64Array(total);
  dist.fill(Infinity);
  const visited: Uint8Array = new Uint8Array(total);
  const heap: IIndexMinHeap = createIndexMinHeap();
  dist[goalIdx] = 0;
  heap.push(0, goalIdx);
  const diagStep: number = spacing * Math.SQRT2;
  while (heap.size() > 0) {
    const cur: number = heap.pop();
    if (visited[cur]!) continue;
    visited[cur] = 1;
    const base: number = dist[cur]!;
    const r: number = (cur / cols) | 0;
    const c: number = cur - r * cols;
    for (let dr: number = -1; dr <= 1; ++dr) {
      const nr: number = r + dr;
      if (nr < 0 || nr >= rows) continue;
      const nRowOff: number = nr * cols;
      for (let dc: number = -1; dc <= 1; ++dc) {
        if (dr === 0 && dc === 0) continue;
        const nc: number = c + dc;
        if (nc < 0 || nc >= cols) continue;
        const ni: number = nRowOff + nc;
        if (blocked[ni]! || visited[ni]!) continue;
        const nextDist: number = base +
          (dr !== 0 && dc !== 0 ? diagStep : spacing);
        if (nextDist < dist[ni]!) {
          dist[ni] = nextDist;
          heap.push(nextDist, ni);
        }
      }
    }
  }

  const slack: number = 2 * diagStep;
  return {
    lower(x: number, z: number): number {
      const c: number = Math.round((x - originX) / spacing);
      const r: number = Math.round((z - originZ) / spacing);
      if (c < minCol || c > maxCol || r < minRow || r > maxRow) return 0;
      const d: number = dist[(r - minRow) * cols + (c - minCol)]!;
      if (d === Infinity) return Infinity;
      const bound: number = (d - slack) / OCTILE_RATIO;
      return bound > 0 ? bound : 0;
    },
  };
}

interface IPairMinHeap {
  push(primary: number, secondary: number, item: number): void;
  pop(): number;
  size(): number;
}

/** Deterministic binary min-heap ordered lexicographically by (primary, secondary, item). */
function createPairMinHeap(): IPairMinHeap {
  const primaries: number[] = [];
  const secondaries: number[] = [];
  const items: number[] = [];
  let length: number = 0;

  function less(i: number, j: number): boolean {
    const pa: number = primaries[i]!, pb: number = primaries[j]!;
    if (pa !== pb) return pa < pb;
    const sa: number = secondaries[i]!, sb: number = secondaries[j]!;
    if (sa !== sb) return sa < sb;
    return items[i]! < items[j]!;
  }

  function swap(i: number, j: number): void {
    const tp: number = primaries[i]!;
    primaries[i] = primaries[j]!;
    primaries[j] = tp;
    const ts: number = secondaries[i]!;
    secondaries[i] = secondaries[j]!;
    secondaries[j] = ts;
    const ti: number = items[i]!;
    items[i] = items[j]!;
    items[j] = ti;
  }

  return {
    push(primary: number, secondary: number, item: number): void {
      let i: number = length++;
      primaries[i] = primary;
      secondaries[i] = secondary;
      items[i] = item;
      while (i > 0) {
        const parent: number = (i - 1) >> 1;
        if (!less(i, parent)) break;
        swap(i, parent);
        i = parent;
      }
    },
    pop(): number {
      const top: number = items[0]!;
      const last: number = --length;
      if (last > 0) {
        primaries[0] = primaries[last]!;
        secondaries[0] = secondaries[last]!;
        items[0] = items[last]!;
        let i: number = 0;
        for (;;) {
          const left: number = (i << 1) + 1;
          if (left >= length) break;
          const right: number = left + 1;
          const smallest: number = right < length && less(right, left)
            ? right
            : left;
          if (!less(smallest, i)) break;
          swap(i, smallest);
          i = smallest;
        }
      }
      return top;
    },
    size(): number {
      return length;
    },
  };
}
