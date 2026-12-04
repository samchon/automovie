import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { solveClosestSegmentParameters, type IPreparedClosestSegment, prepareClosestSegment } from "../../internal/segment-geometry/solveClosestSegmentParameters";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import { physicalHullFlat } from "../../internal/convex-hull/physical-hull/physicalHullFlat";
import { physicalShapeFrame } from "./physicalShapeFrame";
import { prepareReadPhysicalHullFacesPoint } from "../../internal/convex-hull/physical-hull/prepareReadPhysicalHullFacesPoint";
import { prepareSolveHullSegment } from "../../internal/convex-hull/physical-hull/prepareSolveHullSegment";
import { prepareDeepestHullSegment } from "../../internal/convex-hull/physical-hull/prepareDeepestHullSegment";

/*
 * Internal typed entry points for full and scalar shape proximity.
 */
export const physicalShapeQueryImplementation: IPhysicalShapeQueryImplementation =
  {
    prepareFiniteFaceDistance,
    prepareDistance,
    prepareDistanceFromFrame,
    prepareNearest,
    preparePlacedQuery,
  };

function exteriorDistance(x: number, y: number, z: number): number {
  return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0));
}

function prepareFiniteFaceDistance(
  halfWidth: number,
  halfDepth: number,
): (point: IAutoMovieVector3) => number {
  return (point) => exteriorDistance(
    Math.abs(point.x) - halfWidth,
    Math.abs(point.y),
    Math.abs(point.z) - halfDepth,
  );
}
/*
 * Form the untapered round shape's two axis endpoints.
 */
function prepareRoundEnds(
  halfLength: number,
): (
  centre: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => readonly [IAutoMovieVector3, IAutoMovieVector3] {
  const own: IAutoMovieVector3 = { x: 0, y: halfLength, z: 0 };
  return (centre, rotation) => {
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      own,
    );
    return [
      AutoMovieEngineVector3.subtract(centre, axis),
      AutoMovieEngineVector3.add(centre, axis),
    ];
  };
}

/*
 * Full world contact reading of the shared shape-proximity computation.
 *
 * The admitted shape, its parent pose, world segment ends and optional endpoint
 * radii produce distance, surface point, normal and segment point together.
 * physicalShapeNearest selects this mode. Searched segments take their ordered
 * scalar evaluations and one final reading; world vectors are fresh.
 * Parameter shape: The fixed admitted shape geometry used by every query.
 */
function prepareNearest(
  shape: IAutoMoviePhysicalShape,
  taper?: readonly [number, number],
): (
  pose: IAutoMovieRigidTransform,
) => (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
) => IAutoMoviePhysicalShapeNearest.IResult {
  const at = preparePlacedQuery(shape);
  const widening = taper === undefined ? undefined : prepareWidening(taper);
  return (pose) => {
    const { nearest } = at(pose);
    return (a, b) => nearest(a, b, widening);
  };
}

/*
 * Signed distance alone from that same query.
 *
 * The fixed shape, its hull and any bare-round axis are prepared before the
 * parent pose, and the composed frame before the varying world segments. The
 * candidate order, the searched parameter, endpoint comparisons, distance
 * branches and numerical bounds are the contact reading's. Only unobserved
 * final contact fields are omitted.
 * Parameter shape: The fixed admitted shape geometry used by every query.
 */
function prepareDistance(
  shape: IAutoMoviePhysicalShape,
): (
  pose: IAutoMovieRigidTransform,
) => AutoMovieEnginePhysics.ISegmentDistance {
  const at = preparePlacedQuery(shape);
  return (pose) => at(pose).distance;
}

/* Prepare both proximity readings over one geometry and placed shape frame. */
function preparePlacedQuery(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => IQuery {
  const frameAt = physicalShapeFrame.preparePhysicalShapeFrame(shape);
  const query = prepareQuery(shape);
  return (pose) => query(frameAt(pose));
}

/** Prepare scalar segment readings for an already composed shape frame. */
function prepareDistanceFromFrame(
  shape: IAutoMoviePhysicalShape,
): (
  frame: physicalShapeFrame.IFrame,
) => AutoMovieEnginePhysics.ISegmentDistance {
  const query: ReturnType<typeof prepareQuery> = prepareQuery(shape);
  return (frame) => query(frame).distance;
}

/*
 * The single numerical owner behind full and distance-only proximity reads.
 */
function prepareQuery(
  shape: IAutoMoviePhysicalShape,
): (frame: physicalShapeFrame.IFrame) => IQuery {
  const radius: number | undefined =
    shape.kind === "sphere" || shape.kind === "capsule"
      ? shape.radius
      : undefined;
  const roundEnds: ReturnType<typeof prepareRoundEnds> | undefined =
    radius === undefined
      ? undefined
      : prepareRoundEnds(shape.kind === "capsule" ? shape.halfLength : 0);
  // The segment search, its probes and the final contact share one hull.
  const hull: IAutoMoviePhysicalHullFaces.IHull | undefined =
    shape.kind === "hull"
      ? AutoMovieEnginePhysics.physicalShapeHull(shape)
      : undefined;
  const hullSegment:
    | ((a: IAutoMovieVector3, b: IAutoMovieVector3) => number)
    | undefined =
    hull === undefined
      ? undefined
      : prepareSolveHullSegment(hull);
  const localShape: IAutoMoviePhysicalShape =
    shape.kind === "box"
      ? { ...shape, halfExtents: { ...shape.halfExtents } }
      : shape;
  const solid: ISolid = prepareSolid(localShape, hull);
  const boxMinimum: ReturnType<typeof prepareBoxMinimum> | undefined =
    localShape.kind === "box"
      ? prepareBoxMinimum(localShape.halfExtents, solid.distance)
      : undefined;
  return ({ centre, rotation }) => {
    const inverse: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(rotation);
    const ends: readonly [IAutoMovieVector3, IAutoMovieVector3] | undefined =
      roundEnds?.(centre, rotation);

    /*
     * The segment in the shape's frame, located at the parameter its nearest
     * point lies at.
     */
    function locate(
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      widening: Widening | undefined,
    ): ILocated {
      const la: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(a, centre),
      );
      const lb: IAutoMovieVector3 =
        a === b
          ? la
          : AutoMovieEngineQuaternion.rotateVector(
              inverse,
              AutoMovieEngineVector3.subtract(b, centre),
            );
      const dx: number = lb.x - la.x;
      const dy: number = lb.y - la.y;
      const dz: number = lb.z - la.z;
      const point: boolean = la.x === lb.x && la.y === lb.y && la.z === lb.z;
      function along(u: number): IAutoMovieVector3 {
        return { x: la.x + dx * u, y: la.y + dy * u, z: la.z + dz * u };
      }
      const widened: Widening = widening ?? zeroWidening;
      let parameter: number = 0;
      if (!point && boxMinimum !== undefined && widening === undefined) {
        const minimum: number | undefined = boxMinimum(la, lb, along);
        if (minimum !== undefined)
          return { parameter: minimum, point: along(minimum), widened: 0 };
      }
      if (!point && hullSegment !== undefined && widening === undefined) {
        parameter = hullSegment(la, lb);
      } else if (!point) {
        // The search consumes only a scalar; point and normal construction
        // belongs to the final contact reading.
        function gap(u: number): number {
          return solid.distance(along(u)) - widened(u);
        }
        // The gap of a point of the segment from a convex shape, less a radius
        // that is linear along it, is convex in the parameter, so it has one
        // low on the segment, found by Brent's method (`bracketedMinimum`) to
        // `ALONG` of the segment's length and compared with the two ends,
        // which the search does not evaluate.
        const low: IQueryLow = AutoMovieEngineMath.bracketedMinimum(
          gap,
          0,
          1,
          ALONG,
        );
        const start: number = gap(0);
        const end: number = gap(1);
        if (end < start) parameter = 1;
        if (low.value < (parameter === 0 ? start : end)) parameter = low.at;
      }
      return {
        parameter,
        point: along(parameter),
        widened: widened(parameter),
      };
    }
    return {
      roundEnds: ends,
      distance: (a, b, taper) => {
        if (taper === undefined && ends !== undefined)
          return (
            AutoMovieEngineMath.closestPointsBetweenSegments(
              a,
              b,
              ends[0],
              ends[1],
            ).distance - radius!
          );
        const widening = taper === undefined ? undefined : prepareWidening(taper);
        const at: ILocated = locate(a, b, widening);
        return solid.distance(at.point) - at.widened;
      },
      nearest: (a, b, widening) => {
        if (widening === undefined && ends !== undefined) {
          const closest: ReturnType<
            typeof AutoMovieEngineMath.closestPointsBetweenSegments
          > = AutoMovieEngineMath.closestPointsBetweenSegments(
            a,
            b,
            ends[0],
            ends[1],
          );
          const normal: IAutoMovieVector3 =
            closest.distance > 1e-12
              ? AutoMovieEngineVector3.scale(
                  AutoMovieEngineVector3.subtract(
                    closest.pointA,
                    closest.pointB,
                  ),
                  1 / closest.distance,
                )
              : AutoMovieEngineQuaternion.rotateVector(rotation, {
                  x: 1,
                  y: 0,
                  z: 0,
                });
          return {
            distance: closest.distance - radius!,
            point: AutoMovieEngineVector3.add(
              closest.pointB,
              AutoMovieEngineVector3.scale(normal, radius!),
            ),
            normal,
            at: closest.pointA,
          };
        }
        const at: ILocated = locate(a, b, widening);
        const found: ILocal = solid.local(at.point);
        return {
          distance: found.distance - at.widened,
          point: AutoMovieEngineVector3.add(
            centre,
            AutoMovieEngineQuaternion.rotateVector(rotation, found.point),
          ),
          normal: AutoMovieEngineQuaternion.rotateVector(rotation, found.normal),
          at: AutoMovieEngineVector3.add(
            a,
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(b, a),
              at.parameter,
            ),
          ),
        };
      },
    };
  };
}

/** The radius along a tapered segment. */
function prepareWidening(taper: readonly [number, number]): Widening {
  const [from, to] = taper;
  const change: number = to - from;
  return (u) => from + change * u;
}

/*
 * A shape's proximity to points of its own frame.
 */
function prepareSolid(
  shape: IAutoMoviePhysicalShape,
  hull: IAutoMoviePhysicalHullFaces.IHull | undefined,
): ISolid {
  if (shape.kind === "hull") {
    const source: IAutoMoviePhysicalHullFaces.IHull = hull!;
    const { faces, flat } = source;
    const prepared: IAutoMoviePhysicalHullFaces.IHull =
      faces.length === 0
        ? source
        : {
            faces,
            flat: flat ?? physicalHullFlat({ faces }),
            vertices: source.vertices,
            centre: source.centre,
            radius: source.radius,
            depth: source.depth,
            buried: source.buried,
            tolerance: source.tolerance,
          };
    return {
      local: prepareReadPhysicalHullFacesPoint(prepared, true),
      distance: prepareReadPhysicalHullFacesPoint(prepared, false),
    };
  }
  if (shape.kind === "box") return prepareBox(shape.halfExtents);
  if (shape.kind === "sphere" || shape.kind === "capsule")
    return prepareRound(
      shape.kind === "capsule" ? shape.halfLength : 0,
      shape.radius,
    );
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}

/**
 * Recognize an exterior endpoint whose box projection gives the minimum.
 *
 * Adapted from MuJoCo's mjraw_CapsuleBox endpoint projection and feature
 * selection, Apache-2.0, Copyright 2016 Svetoslav Kolev.
 * https://github.com/google-deepmind/mujoco/blob/da8449a12f4c/src/engine/engine_collision_box.c#L200
 *
 * Within a face prism the one exterior coordinate can only recede from the
 * face. Along a parallel edge the clamped displacement stays identical.
 * Both cases retain the existing ordered choice of segment endpoint, including
 * flat minima. For a changing displacement on multiple exterior axes, the
 * rounded norm can mask a tie. Leave those to the full feature query.
 */
function prepareBoxEndpoint(
  half: IAutoMovieVector3,
): (start: IAutoMovieVector3, end: IAutoMovieVector3) => boolean {
  return (start, end) => {
    let outside: number = 0;
    let recedes: boolean = false;
    for (const axis of BOX_AXES) {
      const from: number = start[axis];
      const to: number = end[axis];
      const h: number = half[axis];
      if (Math.abs(from) <= h && Math.abs(to) <= h) continue;
      if (!(from > h && to >= from) && !(from < -h && to <= from)) return false;
      ++outside;
      if (from !== to) recedes = true;
    }
    return outside === 1 || (outside > 1 && !recedes);
  };
}

const BOX_AXES: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];

/**
 * Read the signed gap of an untapered segment to an aligned box. Exterior
 * candidates are its endpoints and the exact nearest pairs with box edges,
 * adapted from MuJoCo mjraw_CapsuleBox (Apache-2.0, Svetoslav Kolev).
 * Crossing segments use the same greatest-plane minimum as a convex hull.
 * https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/src/engine/engine_collision_box.c#L200
 */
function prepareBoxMinimum(
  half: IAutoMovieVector3,
  distance: (point: IAutoMovieVector3) => number,
): (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  along: (u: number) => IAutoMovieVector3,
) => number | undefined {
  const endpoint: ReturnType<typeof prepareBoxEndpoint> =
    prepareBoxEndpoint(half);
  const deepest: ReturnType<typeof prepareDeepestHullSegment> =
    prepareDeepestHullSegment(
      BOX_AXES.flatMap((axis) =>
        [-1, 1].map((sign) => ({
          normal: { x: 0, y: 0, z: 0, [axis]: sign },
          offset: half[axis],
        })),
      ),
    );
  const edges: IPreparedClosestSegment[] = [];
  for (const axis of BOX_AXES) {
    const [u, v] = BOX_AXES.filter((other) => other !== axis);
    for (const side of [-1, 1])
      for (const height of [-1, 1]) {
        const start: IAutoMovieVector3 = {
          ...half,
          [axis]: -half[axis],
          [u!]: side * half[u!],
          [v!]: height * half[v!],
        };
        edges.push(
          prepareClosestSegment(start, {
            ...start,
            [axis]: half[axis],
          }),
        );
      }
  }
  return (a, b, along): number | undefined => {
    const start: IAutoMovieVector3 = along(0);
    const end: IAutoMovieVector3 = along(1);
    if (endpoint(start, end)) return 0;
    const atStart: number = distance(start);
    const atEnd: number = distance(end);
    let parameter: number = atEnd < atStart ? 1 : 0;
    if (endpoint(end, start)) return parameter;
    let gap: number = parameter === 0 ? atStart : atEnd;
    const interior: number | null = deepest(a, b);
    if (interior !== null)
      return distance(along(interior)) < gap ? interior : parameter;

    const segment: IPreparedClosestSegment = prepareClosestSegment(
      a,
      b,
    );
    for (const edge of edges) {
      let candidate: number;
      try {
        candidate = solveClosestSegmentParameters(segment, edge)?.s ?? 0;
      } catch {
        // The segment solver refuses arithmetic whose scaled spans vanish.
        // Retain the original scalar reading for those exceptional ranges.
        return undefined;
      }
      const value: number = distance(along(candidate));
      if (value < gap) {
        parameter = candidate;
        gap = value;
      }
    }
    return parameter;
  };
}

/*
 * The nearest surface point, outward normal and signed distance of an
 * origin-centred box to a point in the box's frame: outside, the point clamped
 * to the box; inside, the projection onto the nearest face.
 */
function prepareBox(h: IAutoMovieVector3): ISolid {
  // One box-distance calculation serves both the scalar search and the final
  // contact.
  function measure(p: IAutoMovieVector3): IBoxGap {
    const qx: number = Math.abs(p.x) - h.x;
    const qy: number = Math.abs(p.y) - h.y;
    const qz: number = Math.abs(p.z) - h.z;
    const outside: number = exteriorDistance(qx, qy, qz);
    const face: "x" | "y" | "z" =
      qx >= qy && qx >= qz ? "x" : qy >= qz ? "y" : "z";
    const depth: number = face === "x" ? qx : face === "y" ? qy : qz;
    return { outside, face, depth };
  }
  return {
    distance: (p) => {
      const { outside, depth }: IBoxGap = measure(p);
      return outside <= 1e-12 ? depth : outside;
    },
    local: (p) => {
      const { outside, face, depth }: IBoxGap = measure(p);
      const outward: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      outward[face] = p[face] < 0 ? -1 : 1;
      if (outside <= 1e-12) {
        const point: IAutoMovieVector3 = { ...p };
        point[face] = outward[face] * h[face];
        return { distance: depth, point, normal: outward };
      }
      const point: IAutoMovieVector3 = {
        x: Math.min(h.x, Math.max(-h.x, p.x)),
        y: Math.min(h.y, Math.max(-h.y, p.y)),
        z: Math.min(h.z, Math.max(-h.z, p.z)),
      };
      return {
        distance: outside,
        point,
        normal: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(p, point),
          1 / outside,
        ),
      };
    },
  };
}

/*
 * The nearest surface point, outward normal and signed distance of an
 * origin-centred Y capsule (a sphere when its half length is 0) to a point in
 * its frame: the axis point nearest the point, moved out by the radius; the
 * local X axis when the point is on the axis.
 */
function prepareRound(half: number, radius: number): ISolid {
  return {
    distance: (p) =>
      AutoMovieEngineVector3.distance(p, {
        x: 0,
        y: Math.min(half, Math.max(-half, p.y)),
        z: 0,
      }) - radius,
    local: (p) => {
      const y: number = Math.min(half, Math.max(-half, p.y));
      const offset: IAutoMovieVector3 = { x: p.x - 0, y: p.y - y, z: p.z - 0 };
      const away: number = AutoMovieEngineVector3.length(offset);
      const normal: IAutoMovieVector3 =
        away > 1e-12
          ? AutoMovieEngineVector3.scale(offset, 1 / away)
          : { x: 1, y: 0, z: 0 };
      return {
        distance: away - radius,
        point: AutoMovieEngineVector3.add(
          { x: 0, y, z: 0 },
          AutoMovieEngineVector3.scale(normal, radius),
        ),
        normal,
      };
    },
  };
}

/*
 * The share of a segment's length its nearest point is located to: under a
 * nanometre on a limb's segment. A box's or a hull's gap has kinks where the
 * nearest feature changes, so a coarser stop would err to first order in it.
 */
const ALONG: number = 1e-9;

/*
 * A shape-local proximity reading before its point and normal return to world
 * space.
 */
interface ILocal {
  /*
   * Signed metres, negative inside the local shape.
   */
  distance: number;

  /*
   * Nearest surface point in the composed shape's local frame, metres.
   */
  point: IAutoMovieVector3;

  /*
   * Outward unit normal in that same local frame.
   */
  normal: IAutoMovieVector3;
}

/*
 * A shape's proximity to points of its own frame.
 */
interface ISolid {
  /*
   * The contact reading of a point.
   */
  local(p: IAutoMovieVector3): ILocal;

  /*
   * Its signed distance alone, metres.
   */
  distance(p: IAutoMovieVector3): number;
}

/*
 * A point's place against an origin-centred box.
 */
interface IBoxGap {
  outside: number;
  face: "x" | "y" | "z";
  depth: number;
}

/*
 * A segment's nearest point in the shape's frame.
 */
interface ILocated {
  /*
   * Its ratio of the segment.
   */
  parameter: number;

  /*
   * The point itself, shape-local metres.
   */
  point: IAutoMovieVector3;

  /*
   * The radius the segment is widened by there, metres.
   */
  widened: number;
}

/*
 * The readings of one placed shape.
 */
interface IQuery {
  readonly roundEnds:
    | readonly [IAutoMovieVector3, IAutoMovieVector3]
    | undefined;
  distance: AutoMovieEnginePhysics.ISegmentDistance;
  nearest(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    widening?: Widening,
  ): IAutoMoviePhysicalShapeNearest.IResult;
}

type Widening = (u: number) => number;

function zeroWidening(): number {
  return 0;
}

interface IPhysicalShapeQueryImplementation {
  prepareFiniteFaceDistance: typeof prepareFiniteFaceDistance;
  prepareDistance: typeof prepareDistance;
  prepareDistanceFromFrame: typeof prepareDistanceFromFrame;
  prepareNearest: typeof prepareNearest;
  preparePlacedQuery: typeof preparePlacedQuery;
}

interface IQueryLow {
  at: number;
  value: number;
}
