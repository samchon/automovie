import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicsGjkTypes } from "../../../physics/collision/AutoMovieCorePhysicsGjkTypes";
import { powBinary64 } from "../../binary64/binary64Operations";
import { GjkEnclosure } from "./GjkEnclosure";
import type { IGjkEnclosedVector } from "./IGjkEnclosedVector";
import type { IGjkInterval } from "./IGjkInterval";
import type { IGjkSupportProbe } from "./IGjkSupportProbe";
import { admitsGjkPoints } from "./admitsGjkPoints";
import { admitsGjkRadius } from "./admitsGjkRadius";
import { certifyGjkDistance } from "./certifyGjkDistance";
import { isGjkProjectionBelow } from "./isGjkProjectionBelow";
import { midpointGjkInterval } from "./midpointGjkInterval";
import { negateGjkInterval } from "./negateGjkInterval";
import { projectGjkUpper } from "./projectGjkUpper";
import { readGjkCorePoints } from "./readGjkCorePoints";
import { toGjkExactInterval } from "./toGjkExactInterval";
import { toGjkExactVector } from "./toGjkExactVector";
import { unresolvedGjkBound } from "./unresolvedGjkBound";

const FILTER_MAX: number = powBinary64(2, 450);
const FILTER_MIN: number = powBinary64(2, -450);

export function preparePhysicalShapeGjkPair(
  a: IAutoMoviePhysicalShape,
  b: IAutoMoviePhysicalShape,
  floor?: number,
): AutoMovieCorePhysicsGjkTypes.PlacedPairBounds {
  const preparation: GjkEnclosure = new GjkEnclosure();
  const first: ILocalCore | undefined = prepareLocalCore(a, preparation);
  const second: ILocalCore | undefined = prepareLocalCore(b, preparation);
  if (first === undefined || second === undefined) return unresolvedGjkBound;
  const radius: IGjkInterval = preparation.add(
    toGjkExactInterval(first.radius),
    toGjkExactInterval(second.radius),
  );
  return (aPose, bPose, axis) => {
    const arithmetic: GjkEnclosure = preparation;
    const rotateA: Rotation | undefined = prepareRotation(
      aPose.rotation,
      arithmetic,
    );
    const rotateB: Rotation | undefined = prepareRotation(
      bPose.rotation,
      arithmetic,
    );
    if (rotateA === undefined || rotateB === undefined) return unresolvedGjkBound();
    // Translate the query by A's parent origin before adding any local offsets.
    const relative: IGjkEnclosedVector = arithmetic.difference(
      toGjkExactVector(bPose.position),
      toGjkExactVector(aPose.position),
    );
    return certifyGjkDistance(
      first.points.map(rotateA),
      second.points.map((point) =>
        arithmetic.vectorSum(relative, rotateB(point)),
      ),
      keepEnclosed,
      probeEnclosed,
      radius,
      floor,
      axis,
      arithmetic,
    );
  };
}

interface ILocalCore {
  points: readonly IGjkEnclosedVector[];
  radius: number;
}

function prepareLocalCore(
  shape: IAutoMoviePhysicalShape,
  arithmetic: GjkEnclosure,
): ILocalCore | undefined {
  const { position, rotation } = shape.transform;
  const radius: number =
    shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;
  if (
    !admitsGjkRadius(radius) ||
    (shape.kind === "capsule" && !admitsGjkRadius(shape.halfLength)) ||
    (shape.kind === "box" &&
      (!admitsGjkRadius(shape.halfExtents.x) ||
        !admitsGjkRadius(shape.halfExtents.y) ||
        !admitsGjkRadius(shape.halfExtents.z)))
  )
    return undefined;
  const rotate: Rotation | undefined = prepareRotation(rotation, arithmetic);
  if (rotate === undefined) return undefined;
  const centre: IGjkEnclosedVector = toGjkExactVector(position);
  if (shape.kind === "sphere") return { points: [centre], radius };
  const points: readonly IAutoMovieVector3[] = readGjkCorePoints(shape)!;
  if (!admitsGjkPoints(points)) return undefined;
  return {
    points: points.map((point) =>
      arithmetic.vectorSum(centre, rotate(toGjkExactVector(point))),
    ),
    radius,
  };
}

type Rotation = (point: IGjkEnclosedVector) => IGjkEnclosedVector;

/** Enclose the matrix of q(0,p)conj(q) divided by q dot q. */
function prepareRotation(
  q: IAutoMovieQuaternion,
  arithmetic: GjkEnclosure,
): Rotation | undefined {
  const components: readonly number[] = [q.x, q.y, q.z, q.w];
  const nonzero: readonly number[] = components.filter((value) => value !== 0);
  if (nonzero.length === 0) return undefined;
  if (nonzero.length === 1) {
    if (q.w !== 0) return (point) => point;
    if (q.x !== 0)
      return (point) => [point[0], negateGjkInterval(point[1]), negateGjkInterval(point[2])];
    if (q.y !== 0)
      return (point) => [negateGjkInterval(point[0]), point[1], negateGjkInterval(point[2])];
    return (point) => [
      negateGjkInterval(point[0]),
      negateGjkInterval(point[1]),
      point[2],
    ];
  }
  const largest: number = Math.max(
    Math.abs(q.x),
    Math.abs(q.y),
    Math.abs(q.z),
    Math.abs(q.w),
  );
  const divisor: IGjkInterval = toGjkExactInterval(
    largest < FILTER_MIN || largest > FILTER_MAX
      ? largest
      : 1,
  );
  const [x, y, z, w] = components.map((value) =>
    arithmetic.divide(toGjkExactInterval(value), divisor),
  ) as [IGjkInterval, IGjkInterval, IGjkInterval, IGjkInterval];
  const xx: IGjkInterval = arithmetic.square(x);
  const yy: IGjkInterval = arithmetic.square(y);
  const zz: IGjkInterval = arithmetic.square(z);
  const ww: IGjkInterval = arithmetic.square(w);
  const norm: IGjkInterval = arithmetic.add(
    arithmetic.add(xx, yy),
    arithmetic.add(zz, ww),
  );
  const xy: IGjkInterval = arithmetic.multiply(x, y);
  const xz: IGjkInterval = arithmetic.multiply(x, z);
  const yz: IGjkInterval = arithmetic.multiply(y, z);
  const xw: IGjkInterval = arithmetic.multiply(x, w);
  const yw: IGjkInterval = arithmetic.multiply(y, w);
  const zw: IGjkInterval = arithmetic.multiply(z, w);
  function twiceSum(a: IGjkInterval, b: IGjkInterval): IGjkInterval {
    return arithmetic.divide(
      arithmetic.multiply(toGjkExactInterval(2), arithmetic.add(a, b)),
      norm,
    );
  }
  function diagonal(a: IGjkInterval, b: IGjkInterval): IGjkInterval {
    return arithmetic.add(
      toGjkExactInterval(1),
      negateGjkInterval(twiceSum(a, b)),
    );
  }
  const rowX: IGjkEnclosedVector = [
    diagonal(yy, zz),
    twiceSum(xy, negateGjkInterval(zw)),
    twiceSum(xz, yw),
  ];
  const rowY: IGjkEnclosedVector = [
    twiceSum(xy, zw),
    diagonal(xx, zz),
    twiceSum(yz, negateGjkInterval(xw)),
  ];
  const rowZ: IGjkEnclosedVector = [
    twiceSum(xz, negateGjkInterval(yw)),
    twiceSum(yz, xw),
    diagonal(xx, yy),
  ];
  return (point) => [
    arithmetic.dot(rowX, point),
    arithmetic.dot(rowY, point),
    arithmetic.dot(rowZ, point),
  ];
}

function keepEnclosed(point: IGjkEnclosedVector): IGjkEnclosedVector {
  return point;
}

function probeEnclosed(
  points: readonly IGjkEnclosedVector[],
  direction: IAutoMovieVector3,
  arithmetic: GjkEnclosure,
): IGjkSupportProbe {
  const dx: number = direction.x;
  const dy: number = direction.y;
  const dz: number = direction.z;
  const count: number = points.length;
  let directionBounds: IGjkEnclosedVector | undefined;
  let bestIndex: number = 0;
  let estimate: number = -Infinity;
  let bestPx: number = 0;
  let bestPy: number = 0;
  let bestPz: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const vertex: IGjkEnclosedVector = points[i]!;
    const px: number = midpointGjkInterval(vertex[0]) * dx;
    const py: number = midpointGjkInterval(vertex[1]) * dy;
    const pz: number = midpointGjkInterval(vertex[2]) * dz;
    const projection: number = px + py + pz;
    if (projection > estimate) {
      estimate = projection;
      bestIndex = i;
      bestPx = px;
      bestPy = py;
      bestPz = pz;
    }
  }
  const point: IGjkEnclosedVector = points[bestIndex]!;
  let maximum: number;
  if (
    point[0][0] === point[0][1] &&
    point[1][0] === point[1][1] &&
    point[2][0] === point[2][1]
  ) {
    maximum = projectGjkUpper(
      point[0][0],
      point[1][0],
      point[2][0],
      direction,
      bestPx,
      bestPy,
      bestPz,
    );
  } else {
    directionBounds = toGjkExactVector(direction);
    maximum = arithmetic.dot(point, directionBounds)[1];
  }
  for (let i: number = 0; i < count; ++i) {
    if (i === bestIndex) continue;
    const vertex: IGjkEnclosedVector = points[i]!;
    const x: IGjkInterval = vertex[0];
    const y: IGjkInterval = vertex[1];
    const z: IGjkInterval = vertex[2];
    if (x[0] === x[1] && y[0] === y[1] && z[0] === z[1]) {
      const px: number = x[0] * dx;
      const py: number = y[0] * dy;
      const pz: number = z[0] * dz;
      const projection: number = px + py + pz;
      if (
        projection < maximum &&
        isGjkProjectionBelow(px, py, pz, projection, maximum)
      )
        continue;
      maximum = Math.max(
        maximum,
        projectGjkUpper(x[0], y[0], z[0], direction, px, py, pz),
      );
    } else {
      directionBounds ??= toGjkExactVector(direction);
      maximum = Math.max(maximum, arithmetic.dot(vertex, directionBounds)[1]);
    }
  }
  return { point, maximum };
}
