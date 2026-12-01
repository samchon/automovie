import type {
  IAutoMovieBuiltElement,
  IAutoMovieEnvironmentOpeningClearance,
  IAutoMovieModel,
  IAutoMovieMovablePanel,
  IAutoMovieOpeningClearance,
  IAutoMovieOpeningSweep,
  IAutoMoviePlanarPoint,
  IAutoMoviePropBox,
  IAutoMovieSubjectBox,
  IAutoMovieTravelMotion,
  IAutoMovieTravelMotionPrismatic,
  IAutoMovieTravelMotionRevolute,
  IAutoMovieVector3,
} from "@automovie/interface";

import { computeModelRestExtent } from "../../film/internal/computeModelRestExtent";
import { setPieceMatrix } from "../../film/staging/internal/setPieceMatrix";
import { AutoMovieEngineMatrix4 } from "../../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { convexHull2D } from "../../math/internal/convexHull2D";
import { transformedBoxBounds } from "../../math/internal/transformedBoxBounds";
import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
import { builtEnvironmentWorldMatrices } from "./builtEnvironmentWorldMatrices";
import { builtOpeningSweepEnvelope } from "./builtOpeningSweepEnvelope";

/*
 * Report where each building opening's moving leaf meets a staged set piece,
 * without refusing any.
 *
 * Each panel is swept over its whole declared travel from the frame the
 * building's current state gives its parent, as `builtOpeningSweepEnvelope`
 * sweeps it. A piece is its runtime model's rest extent through its staged
 * transform, read in plan as the convex hull of its eight corners over their
 * vertical range, as the support report measures it. Set pieces a building
 * lowers itself to are skipped for that building's panels, because the
 * building's own overlap sweep owns them.
 *
 * A revolute panel about a vertical world axis, under a panel frame that is a
 * similarity, turns its leaf about one plan point. The leaf rectangle projects
 * to a convex plan polygon P, and the first turn at which P meets the piece's
 * hull Q is an event where a vertex of one lies on an edge of the other. A P
 * vertex runs on a circle about the pivot that crosses Q's edges, and a Q
 * vertex, seen from the turning leaf, runs on a circle that crosses P's edges,
 * so every contact angle is a circle and segment crossing in closed form. For a
 * leaf hinged on its own edge P is the segment from the pivot, the sweep is the
 * sector of radius `width` and these events are the hull's vertices inside the
 * disc and its edges' crossings with the circle; contact at rest covers the
 * crossings with the rest ray. A prismatic panel along a horizontal world axis
 * translates P, and its events are the same vertex and edge meetings along
 * straight lines. Both need the vertical ranges to meet. Any other panel is
 * judged by its solved envelope box against the piece's world box.
 *
 * Pascal Editor (`pascalorg/editor` at `d1a23f1`, MIT License, Copyright (c)
 * 2026 Pascal Group Inc.) refuses a floor item standing in a door's keep-out
 * box derived from its swing side (`packages/core/src/building/
 * floor-item-fit.ts`, `packages/core/src/agent-operations/door-clearance.ts`).
 * This report measures the region the leaf actually sweeps and the travel at
 * which it first meets the piece, and refuses nothing.
 * Parameter props: The staged set, runtime models and composed buildings.
 * Returns: One finding per panel and piece that meet, ordered by building,
 * opening, panel and node in code-unit order.
 */
export function environmentOpeningClearance(
  props: IAutoMovieEnvironmentOpeningClearance.IProps,
): IAutoMovieOpeningClearance[] {
  const models: Map<string, IAutoMovieModel> = new Map(
    props.models.map((model: IAutoMovieModel): [string, IAutoMovieModel] => [
      model.id,
      model,
    ]),
  );
  const pieces: IPiece[] = [];
  for (const piece of props.set) {
    const model: IAutoMovieModel | undefined = models.get(piece.model);
    const rest: IAutoMoviePropBox | null =
      model === undefined ? null : computeModelRestExtent(model);
    if (rest === null) continue;
    const matrix: number[] = setPieceMatrix(piece);
    const corners: IAutoMovieVector3[] = [];
    for (const x of [rest.min.x, rest.max.x])
      for (const y of [rest.min.y, rest.max.y])
        for (const z of [rest.min.z, rest.max.z])
          corners.push(
            AutoMovieEngineMatrix4.transformPoint(matrix, { x, y, z }),
          );
    const box: IAutoMovieSubjectBox = transformedBoxBounds(rest, matrix);
    pieces.push({
      node: piece.node,
      box,
      hull: planarHull(corners),
      low: box.min.y,
      high: box.max.y,
    });
  }

  const findings: IAutoMovieOpeningClearance[] = [];
  for (const environment of props.buildings) {
    const own: Set<string> = new Set(
      environment.elements
        .filter(
          (element: IAutoMovieBuiltElement): boolean => element.model !== null,
        )
        .map(
          (element: IAutoMovieBuiltElement): string =>
            `${environment.id}/${element.id}`,
        ),
    );
    const staged: Map<string, number[]> =
      builtEnvironmentWorldMatrices(environment);
    const elements: Map<string, IAutoMovieBuiltElement> = new Map(
      environment.elements.map(
        (element: IAutoMovieBuiltElement): [string, IAutoMovieBuiltElement] => [
          element.id,
          element,
        ],
      ),
    );
    const others: IPiece[] = pieces.filter(
      (piece: IPiece): boolean => !own.has(piece.node),
    );
    for (const opening of environment.openings) {
      if (opening.operation === undefined) continue;
      // The envelope is solved only when a panel needs the box comparison.
      let envelope: IAutoMovieOpeningSweep[] | null = null;
      for (const [index, panel] of opening.operation.panels.entries()) {
        const base: number[] = restingFrame(elements, staged, panel);
        const motion: IAutoMovieTravelMotion = panel.motion;
        const sweep: Sweep | null =
          motion.kind === "revolute"
            ? turningSweep(base, panel, motion)
            : slidingSweep(base, panel, motion);
        for (const piece of others) {
          const where: IAutoMovieOpeningClearance.IBase = {
            building: environment.id,
            opening: opening.id,
            panel: panel.id,
            node: piece.node,
          };
          if (sweep !== null) {
            const blockedAt: number | null = sweep(piece);
            if (blockedAt !== null)
              findings.push({ ...where, basis: "exact", blockedAt });
            continue;
          }
          if (envelope === null)
            envelope = builtOpeningSweepEnvelope(environment, opening.id);
          if (boxesMeet(envelope[index]!, piece.box))
            findings.push({ ...where, basis: "bounds", blockedAt: null });
        }
      }
    }
  }
  return findings.sort(
    (
      left: IAutoMovieOpeningClearance,
      right: IAutoMovieOpeningClearance,
    ): number =>
      AutoMovieEngineText.compareCodeUnits(left.building, right.building) ||
      AutoMovieEngineText.compareCodeUnits(left.opening, right.opening) ||
      AutoMovieEngineText.compareCodeUnits(left.panel, right.panel) ||
      AutoMovieEngineText.compareCodeUnits(left.node, right.node),
  );
}

/*
 * How far a world axis may lean from vertical, or from horizontal, and how far
 * a panel frame may depart from a similarity, for the exact sweep to apply.
 */
const AXIS_TOLERANCE: number = 1e-9;

/*
 * One measured staged piece: its node, world box, plan hull and height range.
 */
interface IPiece {
  /*
   * The staged node.
   */
  node: string;

  /*
   * The world-axis-aligned box of its rest extent under its staged transform.
   */
  box: IAutoMovieSubjectBox;

  /*
   * Counter-clockwise convex hull of its eight world corners in plan, with
   * planar `y` holding world Z.
   */
  hull: IAutoMoviePlanarPoint[];

  /*
   * Lowest and highest world height of its corners, metres.
   */
  low: number;
  high: number;
}

/*
 * The travel nearest rest at which one panel's leaf meets a piece, or null
 * when it never does.
 */
type Sweep = (piece: IPiece) => number | null;

/*
 * The world frame a panel's leaf stands in with its own travel at rest.
 *
 * The panel's own displacement is the last factor of its local matrix and moves
 * nothing above it, so its parent's staged matrix times its rest transform is
 * exactly the staging with that one joint removed, as the envelope reads it.
 */
function restingFrame(
  elements: ReadonlyMap<string, IAutoMovieBuiltElement>,
  staged: ReadonlyMap<string, number[]>,
  panel: IAutoMovieMovablePanel,
): number[] {
  const element: IAutoMovieBuiltElement = elements.get(panel.element)!;
  const rest: number[] = AutoMovieEngineMatrix4.compose(
    element.transform.translation,
    element.transform.rotation,
    element.transform.scale,
  );
  return element.parent === null
    ? rest
    : AutoMovieEngineMatrix4.multiply(staged.get(element.parent)!, rest);
}

/*
 * The exact sweep of a revolute panel about a vertical world axis, or null when
 * the axis leans or the frame is not a similarity.
 *
 * Under a similarity `M`, a turn `t` about the local axis is a turn about the
 * world axis `M a` by `t`, or by `-t` when `M` mirrors. With `phi(u, v)` the
 * turn about world +Y taking plan vector `u` to `v`, a leaf point at `u` from
 * the pivot reaches `v` at travel `sense * phi(u, v)`, where `sense` is the
 * sign of the world axis's height times the sign of `M`'s determinant.
 */
function turningSweep(
  base: readonly number[],
  panel: IAutoMovieMovablePanel,
  motion: IAutoMovieTravelMotionRevolute,
): Sweep | null {
  if (!similarity(base)) return null;
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    linear(base, motion.axis),
  );
  if (Math.hypot(axis.x, axis.z) > AXIS_TOLERANCE) return null;
  const sense: number = Math.sign(axis.y) * Math.sign(determinant(base));
  const pivot: IAutoMoviePlanarPoint = plan(
    AutoMovieEngineMatrix4.transformPoint(base, motion.pivot),
  );
  const leaf: ILeaf = leafAtRest(base, panel);
  const { min, max } = motion;
  return (piece: IPiece): number | null => {
    if (!rangesMeet(leaf, piece)) return null;
    if (polygonsMeet(leaf.polygon, piece.hull)) return 0;
    const angles: number[] = [];
    // A leaf vertex at radius r crosses a hull edge.
    for (const vertex of leaf.polygon) {
      const from: IAutoMoviePlanarPoint = minus(vertex, pivot);
      for (const crossing of circleCrossings(
        pivot,
        Math.hypot(from.x, from.y),
        piece.hull,
      ))
        angles.push(sense * turn(from, minus(crossing, pivot)));
    }
    // A hull vertex at radius r, seen from the leaf, crosses a leaf edge.
    for (const vertex of piece.hull) {
      const to: IAutoMoviePlanarPoint = minus(vertex, pivot);
      for (const crossing of circleCrossings(
        pivot,
        Math.hypot(to.x, to.y),
        leaf.polygon,
      ))
        angles.push(sense * turn(minus(crossing, pivot), to));
    }
    const travels: number[] = [];
    for (const angle of angles) {
      const first: number = Math.ceil((min - angle) / (2 * Math.PI));
      const last: number = Math.floor((max - angle) / (2 * Math.PI));
      for (let step: number = first; step <= last; ++step)
        travels.push(angle + step * 2 * Math.PI);
    }
    return nearestRest(travels);
  };
}

/*
 * The exact sweep of a prismatic panel along a horizontal world axis, or null
 * when the axis leans.
 *
 * The leaf translates by `d` times the world image of the unit local axis, so a
 * leaf vertex runs along a line into the hull's edges and a hull vertex, seen
 * from the leaf, runs back along the same line into the leaf's edges. Each
 * meeting is one line and segment intersection in closed form.
 */
function slidingSweep(
  base: readonly number[],
  panel: IAutoMovieMovablePanel,
  motion: IAutoMovieTravelMotionPrismatic,
): Sweep | null {
  const step: IAutoMovieVector3 = linear(
    base,
    AutoMovieEngineVector3.normalize(motion.axis),
  );
  if (Math.abs(step.y) > AXIS_TOLERANCE * AutoMovieEngineVector3.length(step))
    return null;
  const forward: IAutoMoviePlanarPoint = { x: step.x, y: step.z };
  const backward: IAutoMoviePlanarPoint = { x: -step.x, y: -step.z };
  const leaf: ILeaf = leafAtRest(base, panel);
  const { min, max } = motion;
  return (piece: IPiece): number | null => {
    if (!rangesMeet(leaf, piece)) return null;
    if (polygonsMeet(leaf.polygon, piece.hull)) return 0;
    const travels: number[] = [
      ...leaf.polygon.flatMap((vertex: IAutoMoviePlanarPoint): number[] =>
        lineCrossings(vertex, forward, piece.hull),
      ),
      ...piece.hull.flatMap((vertex: IAutoMoviePlanarPoint): number[] =>
        lineCrossings(vertex, backward, leaf.polygon),
      ),
    ].filter((travel: number): boolean => min <= travel && travel <= max);
    return nearestRest(travels);
  };
}

/*
 * A panel's leaf rectangle at rest, in plan and height.
 */
interface ILeaf {
  /*
   * Counter-clockwise convex hull of the rectangle's corners in plan.
   */
  polygon: IAutoMoviePlanarPoint[];

  /*
   * Lowest and highest world height of its corners, metres; a vertical turn
   * or a horizontal slide keeps both.
   */
  low: number;
  high: number;
}

/*
 * Place a panel's element-local `(0, 0)` to `(width, height)` rectangle in the
 * world under its resting frame.
 */
function leafAtRest(
  base: readonly number[],
  panel: IAutoMovieMovablePanel,
): ILeaf {
  const corners: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: panel.width, y: 0, z: 0 },
    { x: panel.width, y: panel.height, z: 0 },
    { x: 0, y: panel.height, z: 0 },
  ].map(
    (corner: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineMatrix4.transformPoint(base, corner),
  );
  const heights: number[] = corners.map(
    (corner: IAutoMovieVector3): number => corner.y,
  );
  return {
    polygon: planarHull(corners),
    low: Math.min(...heights),
    high: Math.max(...heights),
  };
}

/*
 * The least-magnitude travel, preferring the positive one on a tie, or null.
 */
function nearestRest(travels: readonly number[]): number | null {
  let best: number | null = null;
  for (const travel of travels)
    if (
      best === null ||
      Math.abs(travel) < Math.abs(best) ||
      (Math.abs(travel) === Math.abs(best) && travel > best)
    )
      best = travel;
  return best;
}

/*
 * Every point where a circle crosses a closed polygon's edges.
 *
 * A circle of zero radius is the pivot itself, which never moves, so it has
 * no crossing; a leaf or hull touching the pivot meets at rest instead. A
 * tangent the rounding puts just outside the circle is missed, and only a
 * graze is lost with it.
 */
function circleCrossings(
  center: IAutoMoviePlanarPoint,
  radius: number,
  polygon: readonly IAutoMoviePlanarPoint[],
): IAutoMoviePlanarPoint[] {
  const crossings: IAutoMoviePlanarPoint[] = [];
  if (radius === 0) return crossings;
  for (const [from, to] of edges(polygon)) {
    const direction: IAutoMoviePlanarPoint = minus(to, from);
    const offset: IAutoMoviePlanarPoint = minus(from, center);
    const a: number = dot(direction, direction);
    const b: number = 2 * dot(offset, direction);
    const c: number = dot(offset, offset) - radius * radius;
    const discriminant: number = b * b - 4 * a * c;
    if (discriminant < 0) continue;
    const root: number = Math.sqrt(discriminant);
    for (const parameter of [(-b - root) / (2 * a), (-b + root) / (2 * a)])
      if (0 <= parameter && parameter <= 1)
        crossings.push({
          x: from.x + parameter * direction.x,
          y: from.y + parameter * direction.y,
        });
  }
  return crossings;
}

/*
 * Every distance `d` at which `point + d * step` lies on a closed polygon's
 * edges, skipping edges parallel to the step, whose contacts are their end
 * vertices' own events.
 */
function lineCrossings(
  point: IAutoMoviePlanarPoint,
  step: IAutoMoviePlanarPoint,
  polygon: readonly IAutoMoviePlanarPoint[],
): number[] {
  const travels: number[] = [];
  for (const [from, to] of edges(polygon)) {
    const edge: IAutoMoviePlanarPoint = minus(to, from);
    const denominator: number = cross(step, edge);
    if (denominator === 0) continue;
    const gap: IAutoMoviePlanarPoint = minus(from, point);
    const along: number = cross(gap, step) / denominator;
    if (0 <= along && along <= 1) travels.push(cross(gap, edge) / denominator);
  }
  return travels;
}

/*
 * Whether two convex plan polygons share a point, by separating axes.
 *
 * The axes are each edge's normal and, for a polygon collapsed to a segment,
 * also its direction, because two collinear segments project onto their shared
 * normal as one value. Touching counts as meeting.
 */
function polygonsMeet(
  first: readonly IAutoMoviePlanarPoint[],
  second: readonly IAutoMoviePlanarPoint[],
): boolean {
  const axes: IAutoMoviePlanarPoint[] = [];
  for (const polygon of [first, second]) {
    for (const [from, to] of edges(polygon)) {
      const edge: IAutoMoviePlanarPoint = minus(to, from);
      axes.push({ x: -edge.y, y: edge.x });
      if (polygon.length === 2) axes.push(edge);
    }
  }
  return axes.every((axis: IAutoMoviePlanarPoint): boolean => {
    const left: number[] = first.map((point: IAutoMoviePlanarPoint): number =>
      dot(point, axis),
    );
    const right: number[] = second.map((point: IAutoMoviePlanarPoint): number =>
      dot(point, axis),
    );
    return (
      Math.max(...left) >= Math.min(...right) &&
      Math.max(...right) >= Math.min(...left)
    );
  });
}

/*
 * Whether a leaf's height range and a piece's share a height.
 */
function rangesMeet(leaf: ILeaf, piece: IPiece): boolean {
  return leaf.low <= piece.high && piece.low <= leaf.high;
}

/*
 * Whether two world boxes share a point.
 */
function boxesMeet(
  sweep: IAutoMovieOpeningSweep,
  box: IAutoMovieSubjectBox,
): boolean {
  return (["x", "y", "z"] as const).every(
    (axis: "x" | "y" | "z"): boolean =>
      sweep.min[axis] <= box.max[axis] && box.min[axis] <= sweep.max[axis],
  );
}

/*
 * Whether a column-major matrix's linear part is a rotation times one uniform
 * scale, to the relative axis tolerance.
 */
function similarity(matrix: readonly number[]): boolean {
  const columns: IAutoMovieVector3[] = [0, 4, 8].map(
    (offset: number): IAutoMovieVector3 => ({
      x: matrix[offset]!,
      y: matrix[offset + 1]!,
      z: matrix[offset + 2]!,
    }),
  );
  const scale: number = AutoMovieEngineVector3.dot(columns[0]!, columns[0]!);
  const slack: number = AXIS_TOLERANCE * scale;
  return [
    [0, 1],
    [0, 2],
    [1, 2],
  ].every(
    ([first, second]: number[]): boolean =>
      Math.abs(AutoMovieEngineVector3.dot(columns[first]!, columns[second]!)) <=
        slack &&
      Math.abs(
        AutoMovieEngineVector3.dot(columns[second]!, columns[second]!) - scale,
      ) <= slack,
  );
}

/*
 * The determinant of a column-major matrix's linear part.
 */
function determinant(matrix: readonly number[]): number {
  return AutoMovieEngineVector3.dot(
    { x: matrix[0]!, y: matrix[1]!, z: matrix[2]! },
    AutoMovieEngineVector3.cross(
      { x: matrix[4]!, y: matrix[5]!, z: matrix[6]! },
      { x: matrix[8]!, y: matrix[9]!, z: matrix[10]! },
    ),
  );
}

/*
 * Apply a column-major matrix's linear part to a direction.
 */
function linear(
  matrix: readonly number[],
  vector: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: matrix[0]! * vector.x + matrix[4]! * vector.y + matrix[8]! * vector.z,
    y: matrix[1]! * vector.x + matrix[5]! * vector.y + matrix[9]! * vector.z,
    z: matrix[2]! * vector.x + matrix[6]! * vector.y + matrix[10]! * vector.z,
  };
}

/*
 * The counter-clockwise plan hull of world points, planar `y` holding world Z.
 */
function planarHull(
  points: readonly IAutoMovieVector3[],
): IAutoMoviePlanarPoint[] {
  return convexHull2D(points).map(plan);
}

/*
 * A world point's plan position, planar `y` holding world Z.
 */
function plan(point: IAutoMovieVector3): IAutoMoviePlanarPoint {
  return { x: point.x, y: point.z };
}

/*
 * The turn about world +Y, in radians within `[-PI, PI]`, taking plan vector
 * `from` to the direction of `to`.
 *
 * A turn `phi` about +Y takes world `(x, z)` to `(x cos phi + z sin phi,
 * z cos phi - x sin phi)`, so its sine is `from.z to.x - from.x to.z`.
 */
function turn(from: IAutoMoviePlanarPoint, to: IAutoMoviePlanarPoint): number {
  return Math.atan2(from.y * to.x - from.x * to.y, dot(from, to));
}

/*
 * The closing edges of a polygon; a two-point polygon has its one segment.
 */
function edges(
  polygon: readonly IAutoMoviePlanarPoint[],
): Array<[IAutoMoviePlanarPoint, IAutoMoviePlanarPoint]> {
  if (polygon.length < 2) return [];
  if (polygon.length === 2) return [[polygon[0]!, polygon[1]!]];
  return polygon.map(
    (
      point: IAutoMoviePlanarPoint,
      index: number,
    ): [IAutoMoviePlanarPoint, IAutoMoviePlanarPoint] => [
      point,
      polygon[(index + 1) % polygon.length]!,
    ],
  );
}

/*
 * The plan vector from `right` to `left`.
 */
function minus(
  left: IAutoMoviePlanarPoint,
  right: IAutoMoviePlanarPoint,
): IAutoMoviePlanarPoint {
  return { x: left.x - right.x, y: left.y - right.y };
}

/*
 * The plan dot product.
 */
function dot(
  left: IAutoMoviePlanarPoint,
  right: IAutoMoviePlanarPoint,
): number {
  return left.x * right.x + left.y * right.y;
}

/*
 * The plan cross product's out-of-plane component.
 */
function cross(
  left: IAutoMoviePlanarPoint,
  right: IAutoMoviePlanarPoint,
): number {
  return left.x * right.y - left.y * right.x;
}
