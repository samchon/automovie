import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { physicalHullFlat } from "../../convex-hull/physical-hull/physicalHullFlat";
import { prepareDeepestHullSegment } from "../../convex-hull/physical-hull/prepareDeepestHullSegment";
import { prepareReadPhysicalHullFacesPoint } from "../../convex-hull/physical-hull/prepareReadPhysicalHullFacesPoint";
import { prepareSolveHullSegment } from "../../convex-hull/physical-hull/prepareSolveHullSegment";
import { readPhysicalShapeHull } from "../../convex-hull/physical-hull/readPhysicalShapeHull";
import { weldDistance } from "../../mesh-topology/weldDistance";
import { inverse as inverseQuaternion } from "../../rotation/quaternion/inverse";
import { rotateVector as rotateVectorQuaternion } from "../../rotation/quaternion/rotateVector";
import type { IPreparedClosestSegment } from "../../segment-geometry/IPreparedClosestSegment";
import { prepareClosestSegment } from "../../segment-geometry/prepareClosestSegment";
import { segmentShare } from "../../segment-geometry/segmentShare";
import { solveClosestSegmentParameters } from "../../segment-geometry/solveClosestSegmentParameters";
import { add as addVector3 } from "../../vectors/vector3/add";
import { distance as distanceVector3 } from "../../vectors/vector3/distance";
import { length as lengthVector3 } from "../../vectors/vector3/length";
import { scale as scaleVector3 } from "../../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../../vectors/vector3/subtract";
import type { IPhysicalShapeFrame } from "../frame/IPhysicalShapeFrame";
import type { IPhysicalShapeQuery } from "./IPhysicalShapeQuery";
import type { PhysicalShapeQueryWidening } from "./PhysicalShapeQueryWidening";
import { preparePhysicalShapeQueryWidening } from "./preparePhysicalShapeQueryWidening";
import { readExteriorShapeDistance } from "./readExteriorShapeDistance";

/**
 * The single numerical owner behind full and distance-only proximity reads.
 */
export function prepareShapeLocalQuery(
  shape: IAutoMoviePhysicalShape,
): (frame: IPhysicalShapeFrame) => IPhysicalShapeQuery {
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
    shape.kind === "hull" ? readPhysicalShapeHull(shape) : undefined;
  let hullSegment:
    | ((a: IAutoMovieVector3, b: IAutoMovieVector3) => number)
    | undefined;
  let hullSegmentBuilt: boolean = hull === undefined;
  const localShape: IAutoMoviePhysicalShape =
    shape.kind === "box"
      ? { ...shape, halfExtents: { ...shape.halfExtents } }
      : shape;
  const solid: ISolid = prepareSolid(localShape, hull);
  const boxHalf: IAutoMovieVector3 | undefined =
    localShape.kind === "box" ? localShape.halfExtents : undefined;
  let boxMinimum: ReturnType<typeof prepareBoxMinimum> | undefined;
  let boxMinimumBuilt: boolean = localShape.kind !== "box";
  return ({ centre, rotation }) => {
    const inverse: IAutoMovieQuaternion =
      inverseQuaternion(rotation);
    const ix: number = inverse.x;
    const iy: number = inverse.y;
    const iz: number = inverse.z;
    const iw: number = inverse.w;
    const cx: number = centre.x;
    const cy: number = centre.y;
    const cz: number = centre.z;
    const ends: readonly [IAutoMovieVector3, IAutoMovieVector3] | undefined =
      roundEnds?.(centre, rotation);

    /**
     * The segment in the shape's frame, located at the parameter its nearest
     * point lies at.
     */
    function locate(
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      widening: PhysicalShapeQueryWidening | undefined,
    ): ILocated {
      const la: IAutoMovieVector3 = rotateVectorQuaternion(
        inverse,
        subtractVector3(a, centre),
      );
      const lb: IAutoMovieVector3 =
        a === b
          ? la
          : rotateVectorQuaternion(inverse, subtractVector3(b, centre));
      const dx: number = lb.x - la.x;
      const dy: number = lb.y - la.y;
      const dz: number = lb.z - la.z;
      const point: boolean = la.x === lb.x && la.y === lb.y && la.z === lb.z;
      function along(u: number): IAutoMovieVector3 {
        return { x: la.x + dx * u, y: la.y + dy * u, z: la.z + dz * u };
      }
      const widened: PhysicalShapeQueryWidening = widening ?? zeroWidening;
      let parameter: number = 0;
      if (!point && widening === undefined) {
        if (!boxMinimumBuilt) {
          boxMinimum = prepareBoxMinimum(boxHalf!, solid.distance);
          boxMinimumBuilt = true;
        }
        if (boxMinimum !== undefined) {
          const minimum: number | undefined = boxMinimum(la, lb, along);
          if (minimum !== undefined)
            return { parameter: minimum, point: along(minimum), widened: 0 };
        }
      }
      if (!point && hull !== undefined && widening === undefined) {
        if (!hullSegmentBuilt) {
          hullSegment = prepareSolveHullSegment(hull);
          hullSegmentBuilt = true;
        }
        parameter = hullSegment!(la, lb);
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
        const low: IQueryLow = AutoMovieGeometryMath.bracketedMinimum(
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
    let sharedLocalPoint: IAutoMovieVector3 | undefined = { x: 0, y: 0, z: 0 };
    return {
      roundEnds: ends,
      distance: (a, b, taper) => {
        if (taper === undefined) {
          const isPoint: boolean =
            a === b || (a.x === b.x && a.y === b.y && a.z === b.z);
          if (ends !== undefined) {
            if (isPoint) {
              const e0: IAutoMovieVector3 = ends[0];
              const e1: IAutoMovieVector3 = ends[1];
              const sx: number = e1.x - e0.x;
              const sy: number = e1.y - e0.y;
              const sz: number = e1.z - e0.z;
              const px: number = a.x - e0.x;
              const py: number = a.y - e0.y;
              const pz: number = a.z - e0.z;
              const t: number = segmentShare(
                px * sx + py * sy + pz * sz,
                sx * sx + sy * sy + sz * sz,
              );
              const ux: number = px - sx * t;
              const uy: number = py - sy * t;
              const uz: number = pz - sz * t;
              const dSq: number = ux * ux + uy * uy + uz * uz;
              const d: number =
                dSq > 1e-290 && dSq < 1e290
                  ? Math.sqrt(dSq)
                  : hypotBinary64(ux, uy, uz);
              return d - radius!;
            }
            return (
              AutoMovieGeometryMath.closestPointsBetweenSegments(
                a,
                b,
                ends[0],
                ends[1],
              ).distance - radius!
            );
          }
          if (isPoint) {
            // Transform point `a` directly into shape-local frame with zero
            // intermediate allocations.
            const vx: number = a.x - cx;
            const vy: number = a.y - cy;
            const vz: number = a.z - cz;
            const tx: number = 2 * (iy * vz - iz * vy);
            const ty: number = 2 * (iz * vx - ix * vz);
            const tz: number = 2 * (ix * vy - iy * vx);
            const lx: number = vx + iw * tx + (iy * tz - iz * ty);
            const ly: number = vy + iw * ty + (iz * tx - ix * tz);
            const lz: number = vz + iw * tz + (ix * ty - iy * tx);
            if (boxHalf !== undefined) {
              const qx: number = Math.abs(lx) - boxHalf.x;
              const qy: number = Math.abs(ly) - boxHalf.y;
              const qz: number = Math.abs(lz) - boxHalf.z;
              const outside: number = readExteriorShapeDistance(qx, qy, qz);
              return outside <= weldDistance(boxHalf.x + boxHalf.y + boxHalf.z)
                ? qx >= qy && qx >= qz
                  ? qx
                  : qy >= qz
                    ? qy
                    : qz
                : outside;
            }
            const borrowed: IAutoMovieVector3 | undefined = sharedLocalPoint;
            sharedLocalPoint = undefined;
            const localPoint: IAutoMovieVector3 =
              borrowed ?? { x: 0, y: 0, z: 0 };
            try {
              localPoint.x = lx;
              localPoint.y = ly;
              localPoint.z = lz;
              return solid.distance(localPoint);
            } finally {
              if (borrowed !== undefined) sharedLocalPoint = borrowed;
            }
          }
        }
        const widening =
          taper === undefined ? undefined : preparePhysicalShapeQueryWidening(taper);
        const at: ILocated = locate(a, b, widening);
        return solid.distance(at.point) - at.widened;
      },
      nearest: (a, b, widening) => {
        if (widening === undefined && ends !== undefined) {
          const closest: ReturnType<
            typeof AutoMovieGeometryMath.closestPointsBetweenSegments
          > = AutoMovieGeometryMath.closestPointsBetweenSegments(
            a,
            b,
            ends[0],
            ends[1],
          );
          const normal: IAutoMovieVector3 =
            closest.distance > weldDistance(lengthVector3(closest.pointA) + lengthVector3(closest.pointB))
              ? scaleVector3(
                  subtractVector3(
                    closest.pointA,
                    closest.pointB,
                  ),
                  1 / closest.distance,
                )
              : rotateVectorQuaternion(rotation, {
                  x: 1,
                  y: 0,
                  z: 0,
                });
          return {
            distance: closest.distance - radius!,
            point: addVector3(
              closest.pointB,
              scaleVector3(normal, radius!),
            ),
            normal,
            at: closest.pointA,
          };
        }
        const at: ILocated = locate(a, b, widening);
        const found: ILocal = solid.local(at.point);
        return {
          distance: found.distance - at.widened,
          point: addVector3(
            centre,
            rotateVectorQuaternion(rotation, found.point),
          ),
          normal: rotateVectorQuaternion(rotation, found.normal),
          at: addVector3(
            a,
            scaleVector3(
              subtractVector3(b, a),
              at.parameter,
            ),
          ),
        };
      },
    };
  };
}

/**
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
    const axis: IAutoMovieVector3 = rotateVectorQuaternion(rotation, own);
    return [subtractVector3(centre, axis), addVector3(centre, axis)];
  };
}

/**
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
    let localReader: ((p: IAutoMovieVector3) => ILocal) | undefined;
    return {
      local: (p: IAutoMovieVector3): ILocal => {
        localReader ??= prepareReadPhysicalHullFacesPoint(prepared, true);
        return localReader(p);
      },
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
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the endpoint and the
 * feature of a capsule against a box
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
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the candidates of a
 * capsule against a box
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

    const segment: IPreparedClosestSegment = prepareClosestSegment(a, b);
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

/**
 * The nearest surface point, outward normal and signed distance of an
 * origin-centred box to a point in the box's frame: outside, the point clamped
 * to the box; inside, the projection onto the nearest face.
 */
function prepareBox(h: IAutoMovieVector3): ISolid {
  // Nearer to the surface than rounding, a point is on the face that it lies least deep under.
  const near: number = weldDistance(h.x + h.y + h.z);
  // One box-distance calculation serves both the scalar search and the final
  // contact.
  function measure(p: IAutoMovieVector3): IBoxGap {
    const qx: number = Math.abs(p.x) - h.x;
    const qy: number = Math.abs(p.y) - h.y;
    const qz: number = Math.abs(p.z) - h.z;
    const outside: number = readExteriorShapeDistance(qx, qy, qz);
    const face: "x" | "y" | "z" =
      qx >= qy && qx >= qz ? "x" : qy >= qz ? "y" : "z";
    const depth: number = face === "x" ? qx : face === "y" ? qy : qz;
    return { outside, face, depth };
  }
  return {
    distance: (p) => {
      const { outside, depth }: IBoxGap = measure(p);
      return outside <= near ? depth : outside;
    },
    local: (p) => {
      const { outside, face, depth }: IBoxGap = measure(p);
      const outward: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      outward[face] = p[face] < 0 ? -1 : 1;
      if (outside <= near) {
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
        normal: scaleVector3(subtractVector3(p, point), 1 / outside),
      };
    },
  };
}

/**
 * The nearest surface point, outward normal and signed distance of an
 * origin-centred Y capsule (a sphere when its half length is 0) to a point in
 * its frame: the axis point nearest the point, moved out by the radius; the
 * local X axis when the point is on the axis.
 */
function prepareRound(half: number, radius: number): ISolid {
  return {
    distance: (p) =>
      distanceVector3(p, {
        x: 0,
        y: Math.min(half, Math.max(-half, p.y)),
        z: 0,
      }) - radius,
    local: (p) => {
      const y: number = Math.min(half, Math.max(-half, p.y));
      const offset: IAutoMovieVector3 = { x: p.x - 0, y: p.y - y, z: p.z - 0 };
      const away: number = lengthVector3(offset);
      const normal: IAutoMovieVector3 =
        away > weldDistance(half + radius)
          ? scaleVector3(offset, 1 / away)
          : { x: 1, y: 0, z: 0 };
      return {
        distance: away - radius,
        point: addVector3(
          { x: 0, y, z: 0 },
          scaleVector3(normal, radius),
        ),
        normal,
      };
    },
  };
}

/**
 * The share of a segment's length its nearest point is located to: under a
 * nanometre on a limb's segment. A box's or a hull's gap has kinks where the
 * nearest feature changes, so a coarser stop would err to first order in it.
 */
const ALONG: number = 1e-9;

/**
 * A shape-local proximity reading before its point and normal return to world
 * space.
 */
interface ILocal {
  /**
   * Signed metres, negative inside the local shape.
   */
  distance: number;

  /**
   * Nearest surface point in the composed shape's local frame, metres.
   */
  point: IAutoMovieVector3;

  /**
   * Outward unit normal in that same local frame.
   */
  normal: IAutoMovieVector3;
}

/**
 * A shape's proximity to points of its own frame.
 */
interface ISolid {
  /**
   * The contact reading of a point.
   */
  local(p: IAutoMovieVector3): ILocal;

  /**
   * Its signed distance alone, metres.
   */
  distance(p: IAutoMovieVector3): number;
}

/**
 * A point's place against an origin-centred box.
 */
interface IBoxGap {
  outside: number;
  face: "x" | "y" | "z";
  depth: number;
}

/**
 * A segment's nearest point in the shape's frame.
 */
interface ILocated {
  /**
   * Its ratio of the segment.
   */
  parameter: number;

  /**
   * The point itself, shape-local metres.
   */
  point: IAutoMovieVector3;

  /**
   * The radius the segment is widened by there, metres.
   */
  widened: number;
}

interface IQueryLow {
  at: number;
  value: number;
}

function zeroWidening(): number {
  return 0;
}
