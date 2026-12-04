import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { readRotatedVector } from "../../internal/rotation/readRotatedVector";
import type { AutoMovieEnginePhysicsGjkTypes } from "../AutoMovieEnginePhysicsGjkTypes";
import { PhysicalShapeGjkImplementationData } from "./PhysicalShapeGjkImplementationData";

/*
 * Internal typed runtime implementations shared by the query entry modules.
 */
export const physicalShapeGjkImplementation: IPhysicalShapeGjkImplementation = {
  preparePhysicalShapeGjk,
  preparePhysicalShapeGjkPair,
  physicalShapeGjkWitness,
  preparePhysicalShapeGjkSolid,
  physicalShapeGjkCast,
};

/*
 * Closest distance and a witness on the second support-mapped solid. Uses the
 * same simplex reduction as the point/radius query. Original second-solid
 * vertices are retained alongside the simplex for its witness.
 */
function physicalShapeGjkWitness(
  a: AutoMovieEnginePhysicsGjkTypes.Support,
  b: AutoMovieEnginePhysicsGjkTypes.Support,
  tolerance: number,
): IPhysicalShapeGjkWitnessResult {
  // Its own simplices, since the support callbacks could query again.
  const simplex: ISimplex = createSimplex();
  const candidate: ISimplex = createSimplex();
  function difference(direction: IAutoMovieVector3): IDifference {
    const second: IAutoMovieVector3 = {
      ...b(AutoMovieEngineVector3.scale(direction, -1)),
    };
    const first: IAutoMovieVector3 = a(direction);
    return {
      x: first.x - second.x,
      y: first.y - second.y,
      z: first.z - second.z,
      second,
    };
  }
  const start: IDifference = difference({ x: 0, y: -1, z: 0 });
  append(simplex, start.x, start.y, start.z, start.second);
  let ax: number = start.x;
  let ay: number = start.y;
  let az: number = start.z;
  let distance: number = AutoMovieEngineVector3.length({ x: ax, y: ay, z: az });
  for (let i: number = 0; i < 128 && distance > tolerance; ++i) {
    const scale: number = 1 / distance;
    const nx: number = ax * scale;
    const ny: number = ay * scale;
    const nz: number = az * scale;
    const p: IDifference = difference({ x: nx * -1, y: ny * -1, z: nz * -1 });
    if (distance - (p.x * nx + p.y * ny + p.z * nz) <= tolerance) break;
    copySimplex(simplex, candidate);
    append(candidate, p.x, p.y, p.z, p.second);
    if (!reduce(candidate))
      return {
        distance: 0,
        point: witnessPoint(candidate, { x: 0, y: 0, z: 0 }),
      };
    const length: number = AutoMovieEngineVector3.length({
      x: candidate.closestX,
      y: candidate.closestY,
      z: candidate.closestZ,
    });
    if (length >= distance) break;
    copySimplex(candidate, simplex);
    distance = length;
    ax = candidate.closestX;
    ay = candidate.closestY;
    az = candidate.closestZ;
  }
  return { distance, point: witnessPoint(simplex, { x: ax, y: ay, z: az }) };
}

/*
 * A placed shape as a solid: a sphere's centre, a capsule's axis ends, a
 * box's corners or a hull's vertices in the world, widened by the sphere's or
 * the capsule's radius.
 * Parameter shape: The shape.
 * Returns: The solid at its parent pose, world metres.
 */
function preparePhysicalShapeGjkSolid(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => AutoMovieEnginePhysicsGjkTypes.ISolid {
  const own: IAutoMovieRigidTransform = {
    position: { ...shape.transform.position },
    rotation: { ...shape.transform.rotation },
  };
  // A sphere's one point is its centre, which no rotation moves.
  const core: readonly IAutoMovieVector3[] | undefined =
    shape.kind === "hull"
      ? shape.points.map((point) => ({ ...point }))
      : corePoints(shape);
  const radius: number =
    shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;
  return (pose) => {
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(pose.rotation, own.position),
    );
    if (core === undefined) return { points: [centre], radius };
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      pose.rotation,
      own.rotation,
    );
    // One record per placed vertex: the rotated offset is read into the sum
    // directly (`readRotatedVector`), with the same arithmetic as rotating it
    // and adding the centre.
    return {
      points: core.map((p) =>
        readRotatedVector(rotation, p, placedRecord, centre),
      ),
      radius,
    };
  };
}

/*
 * The points of a shape's core about its centre; none for a sphere.
 */
function corePoints(
  shape: IAutoMoviePhysicalShape,
): readonly IAutoMovieVector3[] | undefined {
  if (shape.kind === "sphere") return undefined;
  if (shape.kind === "capsule")
    return [
      { x: 0, y: -shape.halfLength, z: 0 },
      { x: 0, y: shape.halfLength, z: 0 },
    ];
  if (shape.kind === "box") {
    const h: IAutoMovieVector3 = shape.halfExtents;
    const points: IAutoMovieVector3[] = [];
    for (const x of [-h.x, h.x])
      for (const y of [-h.y, h.y])
        for (const z of [-h.z, h.z]) points.push({ x, y, z });
    return points;
  }
  if (shape.kind === "hull") return shape.points;
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}

/*
 * The solid a shape sweeps between two placements, as a convex hull: both
 * placements' core points, widened by the larger radius and by a further
 * margin, the most any point of the shape strays from the straight chord
 * between its two places over the motion.
 * Parameter from: The shape at one end.
 * Parameter to: The same shape at the other end, in the same frame.
 * Parameter stray: The margin, metres, not negative.
 * Returns: The cast.
 */
function physicalShapeGjkCast(
  from: AutoMovieEnginePhysicsGjkTypes.ISolid,
  to: AutoMovieEnginePhysicsGjkTypes.ISolid,
  stray: number,
): AutoMovieEnginePhysicsGjkTypes.ISolid {
  return {
    points: [...from.points, ...to.points],
    radius: Math.max(from.radius, to.radius) + stray,
  };
}

/*
 * The support plane and the ball about a feasible difference bound the signed
 * distance of the widened Minkowski difference. FCL ae86ecde, gjk-inl.h,
 * accumulates the support projection and reduces the feasible simplex.
 * Bullet d3afe761, btGjkPairDetector.cpp, probes A(-v) and B(v).
 */
function preparePhysicalShapeGjk(
  floor?: number,
): (
  a: AutoMovieEnginePhysicsGjkTypes.ISolid,
  b: AutoMovieEnginePhysicsGjkTypes.ISolid,
  axis?: IAutoMovieVector3,
) => AutoMovieEnginePhysicsGjkTypes.IBound {
  if (!validFloor(floor)) return unresolved;
  return (a, b, axis) => {
    const aPoints: readonly IAutoMovieVector3[] = a.points;
    const bPoints: readonly IAutoMovieVector3[] = b.points;
    if (
      !validRadius(a.radius) ||
      !validRadius(b.radius) ||
      !validPoints(aPoints) ||
      !validPoints(bPoints)
    )
      return unresolved();
    const arithmetic: Enclosure = new Enclosure();
    return certify(
      aPoints,
      bPoints,
      exactVector,
      probeExact,
      arithmetic.add(exact(a.radius), exact(b.radius)),
      floor,
      axis,
      arithmetic,
    );
  };
}

function preparePhysicalShapeGjkPair(
  a: IAutoMoviePhysicalShape,
  b: IAutoMoviePhysicalShape,
  floor?: number,
): AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds {
  if (!validFloor(floor)) return unresolved;
  const preparation: Enclosure = new Enclosure();
  const first: ILocalCore | undefined = prepareLocalCore(a, preparation);
  const second: ILocalCore | undefined = prepareLocalCore(b, preparation);
  if (first === undefined || second === undefined) return unresolved;
  const radius: IInterval = preparation.add(
    exact(first.radius),
    exact(second.radius),
  );
  return (aPose, bPose, axis) => {
    if (!finiteVector(aPose.position) || !finiteVector(bPose.position))
      return unresolved();
    const arithmetic: Enclosure = new Enclosure();
    const rotateA: Rotation | undefined = prepareRotation(
      aPose.rotation,
      arithmetic,
    );
    const rotateB: Rotation | undefined = prepareRotation(
      bPose.rotation,
      arithmetic,
    );
    if (rotateA === undefined || rotateB === undefined) return unresolved();
    // Translate the query by A's parent origin before adding any local offsets.
    const relative: IEnclosedVector = arithmetic.difference(
      exactVector(bPose.position),
      exactVector(aPose.position),
    );
    return certify(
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
  points: readonly IEnclosedVector[];
  radius: number;
}

function prepareLocalCore(
  shape: IAutoMoviePhysicalShape,
  arithmetic: Enclosure,
): ILocalCore | undefined {
  const { position, rotation } = shape.transform;
  const radius: number =
    shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;
  if (
    !validRadius(radius) ||
    !finiteVector(position) ||
    (shape.kind === "capsule" && !validRadius(shape.halfLength)) ||
    (shape.kind === "box" &&
      (!validRadius(shape.halfExtents.x) ||
        !validRadius(shape.halfExtents.y) ||
        !validRadius(shape.halfExtents.z)))
  )
    return undefined;
  const rotate: Rotation | undefined = prepareRotation(rotation, arithmetic);
  if (rotate === undefined) return undefined;
  const centre: IEnclosedVector = exactVector(position);
  if (shape.kind === "sphere") return { points: [centre], radius };
  const points: readonly IAutoMovieVector3[] = corePoints(shape)!;
  if (!validPoints(points)) return undefined;
  return {
    points: points.map((point) =>
      arithmetic.vectorSum(centre, rotate(exactVector(point))),
    ),
    radius,
  };
}

function validFloor(floor: number | undefined): boolean {
  return floor === undefined || Number.isFinite(floor);
}

function validRadius(radius: number): boolean {
  return Number.isFinite(radius) && radius >= 0;
}

function validPoints(points: readonly IAutoMovieVector3[]): boolean {
  if (points.length === 0) return false;
  for (const point of points)
    if (point === undefined || !finiteVector(point)) return false;
  return true;
}

function finiteVector(point: IAutoMovieVector3): boolean {
  return (
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    Number.isFinite(point.z)
  );
}

function unresolved(): AutoMovieEnginePhysicsGjkTypes.IBound {
  return { lower: -Infinity, upper: Infinity };
}

function scaledDirection(
  axis: IAutoMovieVector3,
): IAutoMovieVector3 | undefined {
  if (!finiteVector(axis)) return undefined;
  const magnitude: number = Math.max(
    Math.abs(axis.x),
    Math.abs(axis.y),
    Math.abs(axis.z),
  );
  if (magnitude === 0) return undefined;
  return magnitude >= 2 ** -450 && magnitude <= 2 ** 450
    ? { x: axis.x, y: axis.y, z: axis.z }
    : { x: axis.x / magnitude, y: axis.y / magnitude, z: axis.z / magnitude };
}

interface IProofPair {
  first: IEnclosedVector;
  second: IEnclosedVector;
  difference: IEnclosedVector;
}

interface ISupportProbe {
  point: IEnclosedVector;
  maximum: number;
}

/*
 * JoltPhysics 7f019b7 (ConvexHullShape.cpp, HullNoConvex::GetSupport) scans
 * raw vertices and returns just the winner. An exact world vertex likewise
 * needs an interval record only when it enters the distance proof.
 */
function probeExact(
  points: readonly IAutoMovieVector3[],
  direction: IAutoMovieVector3,
): ISupportProbe {
  let point: IAutoMovieVector3 = points[0]!;
  let estimate: number = -Infinity;
  let maximum: number = -Infinity;
  for (const vertex of points) {
    const px: number = vertex.x * direction.x;
    const py: number = vertex.y * direction.y;
    const pz: number = vertex.z * direction.z;
    const projection: number = px + py + pz;
    if (projection > estimate) {
      estimate = projection;
      point = vertex;
    }
    if (
      projection < maximum &&
      projectionBelow(px, py, pz, projection, maximum)
    )
      continue;
    maximum = Math.max(
      maximum,
      projectUpper(vertex.x, vertex.y, vertex.z, direction, px, py, pz),
    );
  }
  return { point: exactVector(point), maximum };
}

function keepEnclosed(point: IEnclosedVector): IEnclosedVector {
  return point;
}

function probeEnclosed(
  points: readonly IEnclosedVector[],
  direction: IAutoMovieVector3,
  arithmetic: Enclosure,
): ISupportProbe {
  let directionBounds: IEnclosedVector | undefined;
  let point: IEnclosedVector = points[0]!;
  let estimate: number = -Infinity;
  let maximum: number = -Infinity;
  for (const vertex of points) {
    const x: IInterval = vertex[0];
    const y: IInterval = vertex[1];
    const z: IInterval = vertex[2];
    const px: number = midpoint(x) * direction.x;
    const py: number = midpoint(y) * direction.y;
    const pz: number = midpoint(z) * direction.z;
    const projection: number = px + py + pz;
    if (projection > estimate) {
      estimate = projection;
      point = vertex;
    }
    if (x[0] === x[1] && y[0] === y[1] && z[0] === z[1]) {
      if (
        projection < maximum &&
        projectionBelow(px, py, pz, projection, maximum)
      )
        continue;
      maximum = Math.max(
        maximum,
        sumUpper(
          sumUpper(
            productUpper(x[0], direction.x, px),
            productUpper(y[0], direction.y, py),
          ),
          productUpper(z[0], direction.z, pz),
        ),
      );
    } else {
      directionBounds ??= exactVector(direction);
      maximum = Math.max(maximum, arithmetic.dot(vertex, directionBounds)[1]);
    }
  }
  return { point, maximum };
}

/* Read the directed upper endpoint of a binary64 vertex's projection. */
function projectUpper(
  x: number,
  y: number,
  z: number,
  direction: IAutoMovieVector3,
  px: number,
  py: number,
  pz: number,
): number {
  return sumUpper(
    sumUpper(
      productUpper(x, direction.x, px),
      productUpper(y, direction.y, py),
    ),
    productUpper(z, direction.z, pz),
  );
}

/**
 * Discard a point projection only when its original directed sum cannot win.
 *
 * Use the absolute-product bound of Rump (2012), section 4, with allowances
 * for the directed operations in addition to the nearest-rounded estimate.
 * https://www.tuhh.de/ti3/paper/rump/Ru11alt.pdf
 *
 * With u = 2^-53 and M the rounded absolute-product sum, stepping each product
 * perturbs their sum by at most 3uM in the admitted range. Each of the four sum
 * operations across the two evaluations contributes at most 4uM, including
 * the directed steps. The final rounded comparison still has over 10uM of
 * slack. The lower magnitude guard absorbs subnormal product errors.
 */
function projectionBelow(
  x: number,
  y: number,
  z: number,
  nearest: number,
  maximum: number,
): boolean {
  const magnitude: number = Math.abs(x) + Math.abs(y) + Math.abs(z);
  return (
    magnitude >= 2 ** -450 &&
    magnitude <= 2 ** 450 &&
    nearest + magnitude * (16 * Number.EPSILON) < maximum
  );
}

function certify<Point>(
  a: readonly Point[],
  b: readonly Point[],
  enclose: (point: Point) => IEnclosedVector,
  probe: (
    points: readonly Point[],
    direction: IAutoMovieVector3,
    arithmetic: Enclosure,
  ) => ISupportProbe,
  radius: IInterval,
  floor: number | undefined,
  seed: IAutoMovieVector3 | undefined,
  arithmetic: Enclosure,
): AutoMovieEnginePhysicsGjkTypes.IBound {
  let lower: number = -Infinity;
  let upper: number = Infinity;
  let axis: IAutoMovieVector3 | undefined;
  let estimatedLower: number = 0;
  function settled(): boolean {
    return floor !== undefined && (lower >= floor || upper < floor);
  }
  function finish(): AutoMovieEnginePhysicsGjkTypes.IBound {
    if (lower > upper) return unresolved();
    return lower > 0 ? { lower, upper, axis: axis! } : { lower, upper };
  }
  function retainUpper(coreUpper: number): void {
    const candidate: number = arithmetic.add(
      exact(coreUpper),
      exact(-radius[0]),
    )[1];
    if (Number.isFinite(candidate)) upper = Math.min(upper, candidate);
  }
  function retainLower(projection: number, direction: IAutoMovieVector3): void {
    if (projection < 0 || !Number.isFinite(projection)) return;
    const length: number = arithmetic.normUpper(exactVector(direction));
    if (!(length > 0) || !Number.isFinite(length)) return;
    const coreLower: number = arithmetic.divide(
      exact(projection),
      exact(length),
    )[0];
    const candidate: number = arithmetic.add(
      exact(coreLower),
      exact(-radius[1]),
    )[0];
    if (Number.isFinite(candidate) && candidate > lower) {
      lower = candidate;
      axis = direction;
    }
  }
  function pair(first: IEnclosedVector, second: IEnclosedVector): IProofPair {
    const difference: IEnclosedVector = arithmetic.difference(first, second);
    retainUpper(arithmetic.normUpper(difference));
    return { first, second, difference };
  }
  function support(direction: IAutoMovieVector3, length: number): IProofPair {
    const first: ISupportProbe = probe(
      a,
      { x: -direction.x, y: -direction.y, z: -direction.z },
      arithmetic,
    );
    const second: ISupportProbe = probe(b, direction, arithmetic);
    const projection: number = arithmetic.add(
      exact(-first.maximum),
      exact(-second.maximum),
    )[0];
    retainLower(projection, direction);
    const selected: IProofPair = pair(first.point, second.point);
    estimatedLower = Math.max(
      estimatedLower,
      AutoMovieEngineVector3.dot(
        direction,
        representative(selected.difference),
      ) / length,
    );
    return selected;
  }

  const initial: IAutoMovieVector3 | undefined =
    seed === undefined ? undefined : scaledDirection(seed);
  if (a.length === 1 && b.length === 1) {
    const only: IProofPair = pair(enclose(a[0]!), enclose(b[0]!));
    if (initial !== undefined) {
      retainLower(
        arithmetic.dot(only.difference, exactVector(initial))[0],
        initial,
      );
      if (settled()) return finish();
    }
    const direction: IAutoMovieVector3 = scaledDirection(
      representative(only.difference),
    ) ?? { x: 1, y: 0, z: 0 };
    retainLower(
      arithmetic.dot(only.difference, exactVector(direction))[0],
      direction,
    );
    return finish();
  }
  const start: IProofPair =
    initial === undefined
      ? pair(enclose(a[0]!), enclose(b[0]!))
      : support(initial, Math.hypot(initial.x, initial.y, initial.z));
  if (settled()) return finish();

  // As in Jolt 7f019b7, GJKClosestPoint.h, the first support can settle
  // the limit before the query needs a simplex.
  const simplex: ISimplex = createSimplex(true);
  let direction: IAutoMovieVector3 = representative(start.difference);
  append(simplex, direction.x, direction.y, direction.z, undefined, start);
  let squared: number = AutoMovieEngineVector3.dot(direction, direction);
  for (;;) {
    const length: number = Math.sqrt(squared);
    if (
      !Number.isFinite(length) ||
      length <= PhysicalShapeGjkImplementationData.ZERO
    ) {
      if (containsOrigin(simplex, arithmetic)) retainUpper(0);
      return finish();
    }
    const next: IProofPair = support(direction, length);
    if (
      settled() ||
      length - estimatedLower <= PhysicalShapeGjkImplementationData.GAP
    )
      return finish();
    const point: IAutoMovieVector3 = representative(next.difference);
    append(simplex, point.x, point.y, point.z, undefined, next);
    if (!reduce(simplex)) {
      if (containsOrigin(simplex, arithmetic)) retainUpper(0);
      return finish();
    }
    retainUpper(feasibleUpper(simplex, arithmetic));
    if (settled()) return finish();
    const after: number =
      simplex.closestX * simplex.closestX +
      simplex.closestY * simplex.closestY +
      simplex.closestZ * simplex.closestZ;
    if (!(after < squared)) return finish();
    direction = {
      x: simplex.closestX,
      y: simplex.closestY,
      z: simplex.closestZ,
    };
    squared = after;
  }
}

/** Evaluate the rounded reduction weights as exact nonnegative coefficients. */
function feasibleUpper(simplex: ISimplex, arithmetic: Enclosure): number {
  if (simplex.count === 1) return Infinity; // This vertex was already admitted.
  let sum: IInterval = ZERO;
  let point: IEnclosedVector = [ZERO, ZERO, ZERO];
  for (let i: number = 0; i < simplex.count; ++i) {
    const weight: number = simplex.proof!.weights[i]!;
    if (!validRadius(weight)) return Infinity;
    const coefficient: IInterval = exact(weight);
    sum = arithmetic.add(sum, coefficient);
    point = arithmetic.vectorSum(
      point,
      arithmetic.scale(simplex.proof!.pairs[i]!.difference, coefficient),
    );
  }
  if (sum[0] <= 0) return Infinity;
  return arithmetic.normUpper([
    arithmetic.divide(point[0], sum),
    arithmetic.divide(point[1], sum),
    arithmetic.divide(point[2], sum),
  ]);
}

/** Verify an origin membership independently of the rounded reducer. */
function containsOrigin(simplex: ISimplex, arithmetic: Enclosure): boolean {
  const points: IEnclosedVector[] = [];
  for (let i: number = 0; i < simplex.count; ++i) {
    const point: IEnclosedVector = simplex.proof!.pairs[i]!.difference;
    if (point.every(isZero)) return true;
    points.push(point);
  }
  const [a, b, c, d] = points;
  if (b === undefined) return false;
  const ab: IEnclosedVector = arithmetic.cross(a!, b);
  if (c === undefined) return ab.every(isZero) && arithmetic.dot(a!, b)[1] <= 0;
  if (d === undefined) {
    const normal: IEnclosedVector = arithmetic.cross(
      arithmetic.difference(b, a!),
      arithmetic.difference(c, a!),
    );
    return (
      normal.some((coordinate) => coordinate[0] > 0 || coordinate[1] < 0) &&
      isZero(arithmetic.dot(a!, normal)) &&
      arithmetic.dot(ab, normal)[0] >= 0 &&
      arithmetic.dot(arithmetic.cross(b, c), normal)[0] >= 0 &&
      arithmetic.dot(arithmetic.cross(c, a!), normal)[0] >= 0
    );
  }
  // The signed cofactors of the augmented vertex matrix are proportional to
  // the origin's barycentric coordinates. A common sign and a nonzero sum
  // establish feasibility without dividing by a potentially small volume.
  const cd: IEnclosedVector = arithmetic.cross(c, d);
  const cofactors: readonly IInterval[] = [
    arithmetic.dot(b, cd),
    negate(arithmetic.dot(a!, cd)),
    arithmetic.dot(ab, d),
    negate(arithmetic.dot(ab, c)),
  ];
  return (
    (cofactors.every((value) => value[0] >= 0) &&
      cofactors.some((value) => value[0] > 0)) ||
    (cofactors.every((value) => value[1] <= 0) &&
      cofactors.some((value) => value[1] < 0))
  );
}

type IInterval = readonly [number, number];
type IEnclosedVector = readonly [IInterval, IInterval, IInterval];
type Rotation = (point: IEnclosedVector) => IEnclosedVector;

const ZERO: IInterval = [0, 0];
const UNBOUNDED: IInterval = [-Infinity, Infinity];

function exact(value: number): IInterval {
  return [value, value];
}

function exactVector(point: IAutoMovieVector3): IEnclosedVector {
  return [exact(point.x), exact(point.y), exact(point.z)];
}

function isZero(interval: IInterval): boolean {
  return interval[0] === 0 && interval[1] === 0;
}

function negate([lo, hi]: IInterval): IInterval {
  return [-hi, -lo];
}

function midpoint(interval: IInterval): number {
  const lo: number = interval[0];
  const hi: number = interval[1];
  return lo === hi ? lo : lo * 0.5 + hi * 0.5;
}

function maxMagnitude(interval: IInterval): number {
  return Math.max(Math.abs(interval[0]), Math.abs(interval[1]));
}

function representative(point: IEnclosedVector): IAutoMovieVector3 {
  return {
    x: midpoint(point[0]),
    y: midpoint(point[1]),
    z: midpoint(point[2]),
  };
}

/**
 * Step to the exact adjacent binary64 number, including at binade boundaries.
 *
 * Rump, Zimmermann, Boldo and Melquiond (2009), algorithm 2 and theorem 2.3.
 * Its middle range rescales by 2^53 before the perturbation to avoid
 * underflow. Infinity handling keeps the enclosure endpoints ordered.
 * https://www.tuhh.de/ti3/paper/rump/RuZiBoMe08.pdf
 */
function step(value: number, upper: boolean): number {
  const unit: number = 2 ** -53 * (1 + Number.EPSILON);
  const signedUnit: number = upper ? unit : -unit;
  const magnitude: number = Math.abs(value);
  if (magnitude >= 2 ** -969 && magnitude < Infinity)
    return value + signedUnit * magnitude;
  if (magnitude < 2 ** -1021) {
    if (value === -Number.MIN_VALUE && upper) return -0;
    return value + (upper ? Number.MIN_VALUE : -Number.MIN_VALUE);
  }
  if (magnitude < Infinity) {
    const scaled: number = value * 2 ** 53;
    return (scaled + signedUnit * Math.abs(scaled)) * 2 ** -53;
  }
  return upper
    ? value === -Infinity
      ? -Number.MAX_VALUE
      : Infinity
    : value === Infinity
      ? Number.MAX_VALUE
      : -Infinity;
}

/** FastTwoSum, Ogita, Rump and Oishi (2005), algorithm 3.2. */
function sumError(a: number, b: number, value: number): number {
  // Order the magnitudes to keep the residual exact under gradual underflow.
  return Math.abs(a) >= Math.abs(b) ? b - (value - a) : a - (value - b);
}

/** TwoProduct, Ogita, Rump and Oishi (2005), algorithm 3.3. */
function productError(a: number, b: number, value: number): number {
  const absA: number = Math.abs(a);
  const absB: number = Math.abs(b);
  // Nonzero terms are multiples of 2^(-450-52) per operand, so the split
  // and residual stay in range here. A NaN residual requests both endpoints.
  if (Math.min(absA, absB) < 2 ** -450 || Math.max(absA, absB) > 2 ** 450)
    return NaN;
  const splitA: number = (2 ** 27 + 1) * a;
  const splitB: number = (2 ** 27 + 1) * b;
  const highA: number = splitA - (splitA - a);
  const highB: number = splitB - (splitB - b);
  const lowA: number = a - highA;
  const lowB: number = b - highB;
  return lowA * lowB - (value - highA * highB - lowA * highB - highA * lowB);
}

/** Read just the upper endpoint of a sum. */
function sumUpper(a: number, b: number): number {
  if (a === 0) return b;
  if (b === 0) return a;
  const value: number = a + b;
  return sumError(a, b, value) <= 0 ? value : step(value, true);
}

/** Read just the upper endpoint of a product. */
function productUpper(a: number, b: number, value: number): number {
  if (a === 0 || b === 0) return 0;
  return a === 1 ||
    b === 1 ||
    a === -1 ||
    b === -1 ||
    productError(a, b, value) <= 0
    ? value
    : step(value, true);
}

/** Binary64 enclosures for the represented inputs and exact rigid rotations. */
class Enclosure {
  private rounded(value: number, error: number = NaN): IInterval {
    if (Number.isNaN(value)) return UNBOUNDED;
    return [
      error >= 0 ? value : step(value, false),
      error <= 0 ? value : step(value, true),
    ];
  }

  private sum(a: number, b: number): IInterval {
    const value: number = a + b;
    if (!Number.isFinite(value)) return this.rounded(value);
    return this.rounded(value, sumError(a, b, value));
  }

  private product(a: number, b: number): IInterval {
    if (a === 0 || b === 0) return ZERO;
    if (a === 1 || b === 1 || a === -1 || b === -1) return exact(a * b);
    const value: number = a * b;
    return this.rounded(value, productError(a, b, value));
  }

  public add(a: IInterval, b: IInterval): IInterval {
    if (isZero(a)) return b;
    if (isZero(b)) return a;
    const low: IInterval = this.sum(a[0], b[0]);
    return a[0] === a[1] && b[0] === b[1]
      ? low
      : [low[0], this.sum(a[1], b[1])[1]];
  }

  public multiply(a: IInterval, b: IInterval): IInterval {
    if (isZero(a) || isZero(b)) return ZERO;
    const loLo: IInterval = this.product(a[0], b[0]);
    if (a[0] === a[1] && b[0] === b[1]) return loLo;
    const loHi: IInterval = this.product(a[0], b[1]);
    const hiLo: IInterval = this.product(a[1], b[0]);
    const hiHi: IInterval = this.product(a[1], b[1]);
    return [
      Math.min(loLo[0], loHi[0], hiLo[0], hiHi[0]),
      Math.max(loLo[1], loHi[1], hiLo[1], hiHi[1]),
    ];
  }

  private quotient(numerator: number, positive: number): IInterval {
    if (numerator === 0) return ZERO;
    if (positive === 1) return exact(numerator);
    const value: number = numerator / positive;
    if (!Number.isFinite(value)) return this.rounded(value);
    const product: IInterval = this.product(value, positive);
    return [
      product[1] <= numerator ? value : step(value, false),
      product[0] >= numerator ? value : step(value, true),
    ];
  }

  public divide(a: IInterval, positive: IInterval): IInterval {
    if (isZero(a)) return ZERO;
    if (!(positive[0] > 0) || !Number.isFinite(positive[1])) return UNBOUNDED;
    const low: IInterval = this.quotient(
      a[0],
      a[0] >= 0 ? positive[1] : positive[0],
    );
    return a[0] === a[1] && positive[0] === positive[1]
      ? low
      : [low[0], this.quotient(a[1], a[1] >= 0 ? positive[0] : positive[1])[1]];
  }

  public square([lo, hi]: IInterval): IInterval {
    const max: number = Math.max(Math.abs(lo), Math.abs(hi));
    const min: number =
      lo <= 0 && hi >= 0 ? 0 : Math.min(Math.abs(lo), Math.abs(hi));
    const upper: IInterval = this.product(max, max);
    return [
      Math.max(0, (min === max ? upper : this.product(min, min))[0]),
      upper[1],
    ];
  }

  public normUpper(point: IEnclosedVector): number {
    const x: IInterval = point[0];
    const y: IInterval = point[1];
    const z: IInterval = point[2];
    const ax: number = maxMagnitude(x);
    const ay: number = maxMagnitude(y);
    const az: number = maxMagnitude(z);
    const largest: number = Math.max(ax, ay, az);
    if (!Number.isFinite(largest) || largest === 0) return largest;
    const scale: number =
      largest < 2 ** -450 || largest > 2 ** 450 ? largest : 1;
    let sx: number = ax;
    let sy: number = ay;
    let sz: number = az;
    if (scale !== 1) {
      const divisor: IInterval = exact(scale);
      sx = maxMagnitude(this.divide(x, divisor));
      sy = maxMagnitude(this.divide(y, divisor));
      sz = maxMagnitude(this.divide(z, divisor));
    }
    const squared: number = sumUpper(
      sumUpper(productUpper(sx, sx, sx * sx), productUpper(sy, sy, sy * sy)),
      productUpper(sz, sz, sz * sz),
    );
    let length: number = Math.sqrt(squared);
    // Verify the square root even on implementations that approximate it.
    if (!(this.product(length, length)[0] >= squared)) {
      length = step(length, true);
      if (!(this.product(length, length)[0] >= squared)) return Infinity;
    }
    return productUpper(length, scale, length * scale);
  }

  public vectorSum(a: IEnclosedVector, b: IEnclosedVector): IEnclosedVector {
    return [this.add(a[0], b[0]), this.add(a[1], b[1]), this.add(a[2], b[2])];
  }

  public difference(a: IEnclosedVector, b: IEnclosedVector): IEnclosedVector {
    return [
      this.add(a[0], negate(b[0])),
      this.add(a[1], negate(b[1])),
      this.add(a[2], negate(b[2])),
    ];
  }

  public scale(a: IEnclosedVector, factor: IInterval): IEnclosedVector {
    return [
      this.multiply(a[0], factor),
      this.multiply(a[1], factor),
      this.multiply(a[2], factor),
    ];
  }

  public dot(a: IEnclosedVector, b: IEnclosedVector): IInterval {
    return this.add(
      this.add(this.multiply(a[0], b[0]), this.multiply(a[1], b[1])),
      this.multiply(a[2], b[2]),
    );
  }

  public cross(a: IEnclosedVector, b: IEnclosedVector): IEnclosedVector {
    return [
      this.add(this.multiply(a[1], b[2]), negate(this.multiply(a[2], b[1]))),
      this.add(this.multiply(a[2], b[0]), negate(this.multiply(a[0], b[2]))),
      this.add(this.multiply(a[0], b[1]), negate(this.multiply(a[1], b[0]))),
    ];
  }
}

/** Enclose the matrix of q(0,p)conj(q) divided by q dot q. */
function prepareRotation(
  q: IAutoMovieQuaternion,
  arithmetic: Enclosure,
): Rotation | undefined {
  if (!finiteVector(q) || !Number.isFinite(q.w)) return undefined;
  const components: readonly number[] = [q.x, q.y, q.z, q.w];
  const nonzero: readonly number[] = components.filter((value) => value !== 0);
  if (nonzero.length === 0) return undefined;
  if (nonzero.length === 1) {
    if (q.w !== 0) return (point) => point;
    if (q.x !== 0)
      return (point) => [point[0], negate(point[1]), negate(point[2])];
    if (q.y !== 0)
      return (point) => [negate(point[0]), point[1], negate(point[2])];
    return (point) => [negate(point[0]), negate(point[1]), point[2]];
  }
  const largest: number = Math.max(
    Math.abs(q.x),
    Math.abs(q.y),
    Math.abs(q.z),
    Math.abs(q.w),
  );
  const divisor: IInterval = exact(
    largest < 2 ** -450 || largest > 2 ** 450 ? largest : 1,
  );
  const [x, y, z, w] = components.map((value) =>
    arithmetic.divide(exact(value), divisor),
  ) as [IInterval, IInterval, IInterval, IInterval];
  const xx: IInterval = arithmetic.square(x);
  const yy: IInterval = arithmetic.square(y);
  const zz: IInterval = arithmetic.square(z);
  const ww: IInterval = arithmetic.square(w);
  const norm: IInterval = arithmetic.add(
    arithmetic.add(xx, yy),
    arithmetic.add(zz, ww),
  );
  const xy: IInterval = arithmetic.multiply(x, y);
  const xz: IInterval = arithmetic.multiply(x, z);
  const yz: IInterval = arithmetic.multiply(y, z);
  const xw: IInterval = arithmetic.multiply(x, w);
  const yw: IInterval = arithmetic.multiply(y, w);
  const zw: IInterval = arithmetic.multiply(z, w);
  function twiceSum(a: IInterval, b: IInterval): IInterval {
    return arithmetic.divide(
      arithmetic.multiply(exact(2), arithmetic.add(a, b)),
      norm,
    );
  }
  function diagonal(a: IInterval, b: IInterval): IInterval {
    return arithmetic.add(exact(1), negate(twiceSum(a, b)));
  }
  const rowX: IEnclosedVector = [
    diagonal(yy, zz),
    twiceSum(xy, negate(zw)),
    twiceSum(xz, yw),
  ];
  const rowY: IEnclosedVector = [
    twiceSum(xy, zw),
    diagonal(xx, zz),
    twiceSum(yz, negate(xw)),
  ];
  const rowZ: IEnclosedVector = [
    twiceSum(xz, negate(yw)),
    twiceSum(yz, xw),
    diagonal(xx, yy),
  ];
  return (point) => [
    arithmetic.dot(rowX, point),
    arithmetic.dot(rowY, point),
    arithmetic.dot(rowZ, point),
  ];
}

/*
 * A rotated offset added to its centre.
 */
function placedRecord(
  x: number,
  y: number,
  z: number,
  centre: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: centre.x + x, y: centre.y + y, z: centre.z + z };
}

/*
 * Map a point of the reduced difference simplex back to the second solid.
 */
function witnessPoint(
  simplex: ISimplex,
  at: IAutoMovieVector3,
): IAutoMovieVector3 {
  const corners: IAutoMovieVector3[] = [];

  for (let i: number = 0; i < simplex.count; ++i) {
    corners.push({
      x: simplex.points[3 * i]!,
      y: simplex.points[3 * i + 1]!,
      z: simplex.points[3 * i + 2]!,
    });
  }
  const [a, b, c, d] = corners;
  const start: IAutoMovieVector3 = simplex.sources[0]!;
  if (b === undefined) return start;
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a!);
  const p: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(at, a!);
  function along(corner: number, weight: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(simplex.sources[corner]!, start),
      weight,
    );
  }
  if (c === undefined)
    return AutoMovieEngineVector3.add(
      start,
      along(
        1,
        AutoMovieEngineVector3.dot(p, u) / AutoMovieEngineVector3.dot(u, u),
      ),
    );

  const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(c, a!);
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(u, v);
  if (d === undefined) {
    const area: number = AutoMovieEngineVector3.dot(normal, normal);
    return AutoMovieEngineVector3.add(
      start,
      AutoMovieEngineVector3.add(
        along(
          1,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.cross(p, v),
            normal,
          ) / area,
        ),
        along(
          2,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.cross(u, p),
            normal,
          ) / area,
        ),
      ),
    );
  }
  const w: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(d, a!);
  const volume: number = AutoMovieEngineVector3.dot(normal, w);
  return AutoMovieEngineVector3.add(
    start,
    AutoMovieEngineVector3.add(
      along(
        1,
        AutoMovieEngineVector3.dot(p, AutoMovieEngineVector3.cross(v, w)) /
          volume,
      ),
      AutoMovieEngineVector3.add(
        along(
          2,
          AutoMovieEngineVector3.dot(p, AutoMovieEngineVector3.cross(w, u)) /
            volume,
        ),
        along(3, AutoMovieEngineVector3.dot(p, normal) / volume),
      ),
    ),
  );
}

/*
 * A simplex of the cores' difference: up to four points, packed as x, y, z in
 * `points`, with each point's second-solid support in `sources` where the
 * witness query keeps them. JoltPhysics 7f019b7 keeps its simplex the same
 * way, in fixed arrays (`Jolt/Geometry/GJKClosestPoint.h`, `mY`, `mP`, `mQ`),
 * so an iteration allocates nothing.
 */
interface ISimplex {
  points: Float64Array;
  count: number;
  sources: (IAutoMovieVector3 | undefined)[];
  proof: ISimplexProof | undefined;

  /*
   * The last reduction's point nearest the origin, and the slots of the
   * feature it lies on, in the order the simplex keeps them.
   */
  closestX: number;
  closestY: number;
  closestZ: number;
  kept: Int8Array;
  keptCount: number;

  /*
   * Staging for a cut and for the best face of a tetrahedron.
   */
  staged: Float64Array;
  stagedSources: (IAutoMovieVector3 | undefined)[];
  bestKept: Int8Array;
}

interface ISimplexProof {
  pairs: IProofPair[];
  staged: IProofPair[];
  weights: Float64Array;
  bestWeights: Float64Array;
}

/*
 * A new, empty simplex.
 */
function createSimplex(certify: boolean = false): ISimplex {
  return {
    points: new Float64Array(12),
    count: 0,
    sources: [],
    proof: certify
      ? {
          pairs: [],
          staged: [],
          weights: new Float64Array(3),
          bestWeights: new Float64Array(3),
        }
      : undefined,
    closestX: 0,
    closestY: 0,
    closestZ: 0,
    kept: new Int8Array(3),
    keptCount: 0,
    staged: new Float64Array(12),
    stagedSources: [],
    bestKept: new Int8Array(3),
  };
}

/*
 * Add a point to a simplex.
 */
function append(
  simplex: ISimplex,
  x: number,
  y: number,
  z: number,
  source: IAutoMovieVector3 | undefined,
  proof?: IProofPair,
): void {
  const at: number = 3 * simplex.count;
  simplex.points[at] = x;
  simplex.points[at + 1] = y;
  simplex.points[at + 2] = z;
  simplex.sources[simplex.count] = source;
  if (proof !== undefined) simplex.proof!.pairs[simplex.count] = proof;
  ++simplex.count;
}

/*
 * Copy one simplex into another.
 */
function copySimplex(from: ISimplex, to: ISimplex): void {
  to.points.set(from.points);
  for (let i: number = 0; i < from.count; ++i) to.sources[i] = from.sources[i];
  to.count = from.count;
}

/*
 * The tetrahedron's faces, each with the vertex opposite it: `[p, q, r, s]`,
 * `[p, r, s, q]`, `[p, s, q, r]` and `[q, s, r, p]` of its slots 0 to 3.
 */
const FACES: Int8Array = new Int8Array([
  0, 1, 2, 3, 0, 2, 3, 1, 0, 3, 1, 2, 1, 3, 2, 0,
]);

/*
 * The point of a simplex's hull nearest the origin, read into `closest`, and
 * the simplex cut in place to the fewest of its points whose hull holds it
 * (Ericson 2005, 5.1.5 for a triangle, 5.1.6 for a tetrahedron). False, with
 * the simplex unchanged, where a tetrahedron holds the origin.
 */
function reduce(simplex: ISimplex): boolean {
  const points: Float64Array = simplex.points;
  if (simplex.count === 2) {
    segment(simplex, points, 0, 1);
    cut(simplex);
    return true;
  }
  if (simplex.count === 3) {
    triangle(simplex, points, 0, 1, 2);
    cut(simplex);
    return true;
  }
  let found: boolean = false;
  let least: number = Infinity;
  let bx: number = 0;
  let by: number = 0;
  let bz: number = 0;
  let bestCount: number = 0;
  for (let f: number = 0; f < 16; f += 4) {
    if (
      !outside(points, FACES[f]!, FACES[f + 1]!, FACES[f + 2]!, FACES[f + 3]!)
    )
      continue;
    triangle(simplex, points, FACES[f]!, FACES[f + 1]!, FACES[f + 2]!);
    const d: number =
      simplex.closestX * simplex.closestX +
      simplex.closestY * simplex.closestY +
      simplex.closestZ * simplex.closestZ;
    if (d < least) {
      least = d;
      found = true;
      bx = simplex.closestX;
      by = simplex.closestY;
      bz = simplex.closestZ;
      bestCount = simplex.keptCount;
      simplex.bestKept.set(simplex.kept);
      simplex.proof?.bestWeights.set(simplex.proof.weights);
    }
  }
  if (!found) return false;
  simplex.closestX = bx;
  simplex.closestY = by;
  simplex.closestZ = bz;
  simplex.keptCount = bestCount;
  simplex.kept.set(simplex.bestKept);
  simplex.proof?.weights.set(simplex.proof.bestWeights);
  cut(simplex);
  return true;
}

/*
 * Keep only the slots `kept` names, in its order.
 */
function cut(simplex: ISimplex): void {
  const points: Float64Array = simplex.points;
  for (let i: number = 0; i < simplex.keptCount; ++i) {
    const from: number = 3 * simplex.kept[i]!;
    simplex.staged[3 * i] = points[from]!;
    simplex.staged[3 * i + 1] = points[from + 1]!;
    simplex.staged[3 * i + 2] = points[from + 2]!;
    simplex.stagedSources[i] = simplex.sources[simplex.kept[i]!];
    if (simplex.proof !== undefined)
      simplex.proof.staged[i] = simplex.proof.pairs[simplex.kept[i]!]!;
  }
  for (let i: number = 0; i < 3 * simplex.keptCount; ++i)
    points[i] = simplex.staged[i]!;
  for (let i: number = 0; i < simplex.keptCount; ++i) {
    simplex.sources[i] = simplex.stagedSources[i];
    if (simplex.proof !== undefined)
      simplex.proof.pairs[i] = simplex.proof.staged[i]!;
  }
  simplex.count = simplex.keptCount;
}

/*
 * A segment's point nearest the origin, and the endpoints that hold it.
 */
function segment(
  simplex: ISimplex,
  points: Float64Array,
  p: number,
  q: number,
): void {
  const px: number = points[3 * p]!;
  const py: number = points[3 * p + 1]!;
  const pz: number = points[3 * p + 2]!;
  const pqx: number = points[3 * q]! - px;
  const pqy: number = points[3 * q + 1]! - py;
  const pqz: number = points[3 * q + 2]! - pz;
  const length: number = pqx * pqx + pqy * pqy + pqz * pqz;
  const t: number =
    length > 0
      ? Math.min(1, Math.max(0, -(px * pqx + py * pqy + pz * pqz) / length))
      : 0;
  if (t <= 0) {
    simplex.kept[0] = p;
    simplex.keptCount = 1;
  } else if (t >= 1) {
    simplex.kept[0] = q;
    simplex.keptCount = 1;
  } else {
    simplex.kept[0] = p;
    simplex.kept[1] = q;
    edgeWeights(simplex, t);
    simplex.keptCount = 2;
  }
  simplex.closestX = px + pqx * t;
  simplex.closestY = py + pqy * t;
  simplex.closestZ = pz + pqz * t;
}

/*
 * A triangle's point nearest the origin by its Voronoi regions (Ericson 2005,
 * `ClosestPtPointTriangle`, with the point at the origin), and the vertices of
 * the feature it lies on.
 */
function triangle(
  simplex: ISimplex,
  points: Float64Array,
  a: number,
  b: number,
  c: number,
): void {
  const ax: number = points[3 * a]!;
  const ay: number = points[3 * a + 1]!;
  const az: number = points[3 * a + 2]!;
  const bx: number = points[3 * b]!;
  const by: number = points[3 * b + 1]!;
  const bz: number = points[3 * b + 2]!;
  const cx: number = points[3 * c]!;
  const cy: number = points[3 * c + 1]!;
  const cz: number = points[3 * c + 2]!;
  const abx: number = bx - ax;
  const aby: number = by - ay;
  const abz: number = bz - az;
  const acx: number = cx - ax;
  const acy: number = cy - ay;
  const acz: number = cz - az;
  const d1: number = -(abx * ax + aby * ay + abz * az);
  const d2: number = -(acx * ax + acy * ay + acz * az);
  if (d1 <= 0 && d2 <= 0) return vertex(simplex, a, ax, ay, az);
  const d3: number = -(abx * bx + aby * by + abz * bz);
  const d4: number = -(acx * bx + acy * by + acz * bz);
  if (d3 >= 0 && d4 <= d3) return vertex(simplex, b, bx, by, bz);
  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const s: number = d1 / (d1 - d3);
    return edge(simplex, a, b, s, ax + abx * s, ay + aby * s, az + abz * s);
  }
  const d5: number = -(abx * cx + aby * cy + abz * cz);
  const d6: number = -(acx * cx + acy * cy + acz * cz);
  if (d6 >= 0 && d5 <= d6) return vertex(simplex, c, cx, cy, cz);
  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const s: number = d2 / (d2 - d6);
    return edge(simplex, a, c, s, ax + acx * s, ay + acy * s, az + acz * s);
  }
  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const s: number = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return edge(
      simplex,
      b,
      c,
      s,
      bx + (cx - bx) * s,
      by + (cy - by) * s,
      bz + (cz - bz) * s,
    );
  }
  const sum: number = va + vb + vc;
  if (Math.abs(sum) <= 0) {
    // A triangle of no area: the nearest of its three edges, the first where
    // no distance compares (a NaN coordinate).
    let least: number = Infinity;
    let nx: number = 0;
    let ny: number = 0;
    let nz: number = 0;
    let first: number = a;
    let second: number = a;
    let count: number = 0;
    let weight: number = 0;
    for (const [p, q] of [
      [a, b],
      [b, c],
      [a, c],
    ] as const) {
      segment(simplex, points, p, q);
      const d: number =
        simplex.closestX * simplex.closestX +
        simplex.closestY * simplex.closestY +
        simplex.closestZ * simplex.closestZ;
      if (d < least) {
        least = d;
        nx = simplex.closestX;
        ny = simplex.closestY;
        nz = simplex.closestZ;
        first = simplex.kept[0]!;
        second = simplex.kept[1]!;
        count = simplex.keptCount;
        weight = simplex.proof?.weights[1] ?? 0;
      }
    }
    if (count === 0) return segment(simplex, points, a, b);
    simplex.closestX = nx;
    simplex.closestY = ny;
    simplex.closestZ = nz;
    simplex.kept[0] = first;
    simplex.kept[1] = second;
    edgeWeights(simplex, weight);
    simplex.keptCount = count;
    return;
  }
  const v: number = vb / sum;
  const w: number = vc / sum;
  simplex.closestX = ax + (abx * v + acx * w);
  simplex.closestY = ay + (aby * v + acy * w);
  simplex.closestZ = az + (abz * v + acz * w);
  simplex.kept[0] = a;
  simplex.kept[1] = b;
  simplex.kept[2] = c;
  if (simplex.proof !== undefined) {
    simplex.proof.weights[0] = 1 - v - w;
    simplex.proof.weights[1] = v;
    simplex.proof.weights[2] = w;
  }
  simplex.keptCount = 3;
}

/*
 * The nearest point at one vertex.
 */
function vertex(
  simplex: ISimplex,
  i: number,
  x: number,
  y: number,
  z: number,
): void {
  simplex.closestX = x;
  simplex.closestY = y;
  simplex.closestZ = z;
  simplex.kept[0] = i;
  simplex.keptCount = 1;
}

/*
 * The nearest point on one edge.
 */
function edge(
  simplex: ISimplex,
  i: number,
  j: number,
  weight: number,
  x: number,
  y: number,
  z: number,
): void {
  simplex.closestX = x;
  simplex.closestY = y;
  simplex.closestZ = z;
  simplex.kept[0] = i;
  simplex.kept[1] = j;
  edgeWeights(simplex, weight);
  simplex.keptCount = 2;
}

function edgeWeights(simplex: ISimplex, weight: number): void {
  if (simplex.proof === undefined) return;
  simplex.proof.weights[0] = 1 - weight;
  simplex.proof.weights[1] = weight;
}

/*
 * Whether the origin lies outside a tetrahedron's face `abc`, on the side away
 * from its fourth vertex `d`; a face of a flat tetrahedron counts as outside,
 * so its nearest point is still read (Ericson 2005, `PointOutsideOfPlane`).
 */
function outside(
  points: Float64Array,
  a: number,
  b: number,
  c: number,
  d: number,
): boolean {
  const ax: number = points[3 * a]!;
  const ay: number = points[3 * a + 1]!;
  const az: number = points[3 * a + 2]!;
  const ux: number = points[3 * b]! - ax;
  const uy: number = points[3 * b + 1]! - ay;
  const uz: number = points[3 * b + 2]! - az;
  const wx: number = points[3 * c]! - ax;
  const wy: number = points[3 * c + 1]! - ay;
  const wz: number = points[3 * c + 2]! - az;
  const nx: number = uy * wz - uz * wy;
  const ny: number = uz * wx - ux * wz;
  const nz: number = ux * wy - uy * wx;
  const origin: number = -(ax * nx + ay * ny + az * nz);
  const fourth: number =
    (points[3 * d]! - ax) * nx +
    (points[3 * d + 1]! - ay) * ny +
    (points[3 * d + 2]! - az) * nz;
  return fourth === 0 || origin * fourth < 0;
}
interface IPhysicalShapeGjkImplementation {
  preparePhysicalShapeGjk: typeof preparePhysicalShapeGjk;
  preparePhysicalShapeGjkPair: typeof preparePhysicalShapeGjkPair;
  physicalShapeGjkWitness: typeof physicalShapeGjkWitness;
  preparePhysicalShapeGjkSolid: typeof preparePhysicalShapeGjkSolid;
  physicalShapeGjkCast: typeof physicalShapeGjkCast;
}

/*
 * A support point of the solids' difference with the second solid's.
 */
interface IDifference {
  x: number;
  y: number;
  z: number;
  second: IAutoMovieVector3;
}

interface IPhysicalShapeGjkWitnessResult {
  distance: number;
  point: IAutoMovieVector3;
}
