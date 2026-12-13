import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";
import { powBinary64 } from "../../binary64/binary64Operations";
import { dot as dotVector3 } from "../../vectors/vector3/dot";
import { GjkEnclosure } from "./GjkEnclosure";
import type { IGjkEnclosedVector } from "./IGjkEnclosedVector";
import type { IGjkInterval } from "./IGjkInterval";
import type { IGjkProofPair } from "./IGjkProofPair";
import type { IGjkSimplex } from "./IGjkSimplex";
import type { IGjkSupportProbe } from "./IGjkSupportProbe";
import { appendGjkSimplex } from "./appendGjkSimplex";
import { createGjkSimplex } from "./createGjkSimplex";
import { gjkConvergenceGap } from "./gjkConvergenceGap";
import { gjkZeroDistance } from "./gjkZeroDistance";
import { gjkZeroInterval } from "./gjkZeroInterval";
import { isGjkZeroInterval } from "./isGjkZeroInterval";
import { midpointGjkInterval } from "./midpointGjkInterval";
import { negateGjkInterval } from "./negateGjkInterval";
import { reduceGjkSimplex } from "./reduceGjkSimplex";
import { toGjkExactInterval } from "./toGjkExactInterval";
import { toGjkExactVector } from "./toGjkExactVector";
import { unresolvedGjkBound } from "./unresolvedGjkBound";

export function certifyGjkDistance<Point>(
  a: readonly Point[],
  b: readonly Point[],
  enclose: (point: Point) => IGjkEnclosedVector,
  probe: (
    points: readonly Point[],
    direction: IAutoMovieVector3,
    arithmetic: GjkEnclosure,
  ) => IGjkSupportProbe,
  radius: IGjkInterval,
  floor: number | undefined,
  seed: IAutoMovieVector3 | undefined,
  arithmetic: GjkEnclosure,
): AutoMovieEnginePhysicsGjkTypes.IBound {
  let lower: number = -Infinity;
  let upper: number = Infinity;
  let axis: IAutoMovieVector3 | undefined;
  let estimatedLower: number = 0;
  function settled(): boolean {
    return floor !== undefined && (lower >= floor || upper < floor);
  }
  function finish(): AutoMovieEnginePhysicsGjkTypes.IBound {
    if (lower > upper) return unresolvedGjkBound();
    return lower > 0 ? { lower, upper, axis: axis! } : { lower, upper };
  }
  function retainUpper(coreUpper: number): void {
    const candidate: number = arithmetic.add(
      toGjkExactInterval(coreUpper),
      toGjkExactInterval(-radius[0]),
    )[1];
    if (Number.isFinite(candidate)) upper = Math.min(upper, candidate);
  }
  function retainLower(projection: number, direction: IAutoMovieVector3): void {
    if (projection < 0 || !Number.isFinite(projection)) return;
    const length: number = arithmetic.normUpper(toGjkExactVector(direction));
    if (!(length > 0) || !Number.isFinite(length)) return;
    const coreLower: number = arithmetic.divide(
      toGjkExactInterval(projection),
      toGjkExactInterval(length),
    )[0];
    const candidate: number = arithmetic.add(
      toGjkExactInterval(coreLower),
      toGjkExactInterval(-radius[1]),
    )[0];
    if (Number.isFinite(candidate) && candidate > lower) {
      lower = candidate;
      axis = direction;
    }
  }
  function pair(first: IGjkEnclosedVector, second: IGjkEnclosedVector): IGjkProofPair {
    const difference: IGjkEnclosedVector = arithmetic.difference(first, second);
    retainUpper(arithmetic.normUpper(difference));
    return { first, second, difference };
  }
  function support(direction: IAutoMovieVector3, length: number): IGjkProofPair {
    const first: IGjkSupportProbe = probe(
      a,
      { x: -direction.x, y: -direction.y, z: -direction.z },
      arithmetic,
    );
    const second: IGjkSupportProbe = probe(b, direction, arithmetic);
    const projection: number = arithmetic.add(
      toGjkExactInterval(-first.maximum),
      toGjkExactInterval(-second.maximum),
    )[0];
    retainLower(projection, direction);
    const selected: IGjkProofPair = pair(first.point, second.point);
    estimatedLower = Math.max(
      estimatedLower,
      dotVector3(
        direction,
        representative(selected.difference),
      ) / length,
    );
    return selected;
  }

  const initial: IAutoMovieVector3 | undefined =
    seed === undefined ? undefined : scaledDirection(seed);
  if (a.length === 1 && b.length === 1) {
    const only: IGjkProofPair = pair(enclose(a[0]!), enclose(b[0]!));
    if (initial !== undefined) {
      retainLower(
        arithmetic.dot(only.difference, toGjkExactVector(initial))[0],
        initial,
      );
      if (settled()) return finish();
    }
    const direction: IAutoMovieVector3 = scaledDirection(
      representative(only.difference),
    ) ?? { x: 1, y: 0, z: 0 };
    retainLower(
      arithmetic.dot(only.difference, toGjkExactVector(direction))[0],
      direction,
    );
    return finish();
  }
  const start: IGjkProofPair =
    initial === undefined
      ? pair(enclose(a[0]!), enclose(b[0]!))
      : support(initial, Math.hypot(initial.x, initial.y, initial.z));
  if (settled()) return finish();

  // As in Jolt 7f019b7, GJKClosestPoint.h, the first support can settle
  // the limit before the query needs a simplex.
  const simplex: IGjkSimplex = createGjkSimplex(true);
  let direction: IAutoMovieVector3 = representative(start.difference);
  appendGjkSimplex(
    simplex,
    direction.x,
    direction.y,
    direction.z,
    undefined,
    start,
  );
  let squared: number = dotVector3(direction, direction);
  for (;;) {
    const length: number = Math.sqrt(squared);
    if (
      !Number.isFinite(length) ||
      length <= gjkZeroDistance
    ) {
      if (containsOrigin(simplex, arithmetic)) retainUpper(0);
      return finish();
    }
    const next: IGjkProofPair = support(direction, length);
    if (
      settled() ||
      length - estimatedLower <= gjkConvergenceGap
    )
      return finish();
    const point: IAutoMovieVector3 = representative(next.difference);
    appendGjkSimplex(simplex, point.x, point.y, point.z, undefined, next);
    if (!reduceGjkSimplex(simplex)) {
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

function scaledDirection(
  axis: IAutoMovieVector3,
): IAutoMovieVector3 | undefined {
  const magnitude: number = Math.max(
    Math.abs(axis.x),
    Math.abs(axis.y),
    Math.abs(axis.z),
  );
  if (magnitude === 0) return undefined;
  return magnitude >= powBinary64(2, -450) && magnitude <= powBinary64(2, 450)
    ? { x: axis.x, y: axis.y, z: axis.z }
    : { x: axis.x / magnitude, y: axis.y / magnitude, z: axis.z / magnitude };
}

/** Evaluate the rounded reduction weights as exact nonnegative coefficients. */
function feasibleUpper(simplex: IGjkSimplex, arithmetic: GjkEnclosure): number {
  if (simplex.count === 1) return Infinity; // This vertex was already admitted.
  let sum: IGjkInterval = gjkZeroInterval;
  let point: IGjkEnclosedVector = [
    gjkZeroInterval,
    gjkZeroInterval,
    gjkZeroInterval,
  ];
  for (let i: number = 0; i < simplex.count; ++i) {
    const weight: number = simplex.proof!.weights[i]!;
    // A rounded reduction weight that is negative or overflowed proves nothing.
    if (weight < 0 || weight === Infinity) return Infinity;
    const coefficient: IGjkInterval = toGjkExactInterval(weight);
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
function containsOrigin(simplex: IGjkSimplex, arithmetic: GjkEnclosure): boolean {
  const points: IGjkEnclosedVector[] = [];
  for (let i: number = 0; i < simplex.count; ++i) {
    const point: IGjkEnclosedVector = simplex.proof!.pairs[i]!.difference;
    if (point.every(isGjkZeroInterval)) return true;
    points.push(point);
  }
  const [a, b, c, d] = points;
  if (b === undefined) return false;
  const ab: IGjkEnclosedVector = arithmetic.cross(a!, b);
  if (c === undefined) return ab.every(isGjkZeroInterval) && arithmetic.dot(a!, b)[1] <= 0;
  if (d === undefined) {
    const normal: IGjkEnclosedVector = arithmetic.cross(
      arithmetic.difference(b, a!),
      arithmetic.difference(c, a!),
    );
    return (
      normal.some((coordinate) => coordinate[0] > 0 || coordinate[1] < 0) &&
      isGjkZeroInterval(arithmetic.dot(a!, normal)) &&
      arithmetic.dot(ab, normal)[0] >= 0 &&
      arithmetic.dot(arithmetic.cross(b, c), normal)[0] >= 0 &&
      arithmetic.dot(arithmetic.cross(c, a!), normal)[0] >= 0
    );
  }
  // The signed cofactors of the augmented vertex matrix are proportional to
  // the origin's barycentric coordinates. A common sign and a nonzero sum
  // establish feasibility without dividing by a potentially small volume.
  const cd: IGjkEnclosedVector = arithmetic.cross(c, d);
  const cofactors: readonly IGjkInterval[] = [
    arithmetic.dot(b, cd),
    negateGjkInterval(arithmetic.dot(a!, cd)),
    arithmetic.dot(ab, d),
    negateGjkInterval(arithmetic.dot(ab, c)),
  ];
  return (
    (cofactors.every((value) => value[0] >= 0) &&
      cofactors.some((value) => value[0] > 0)) ||
    (cofactors.every((value) => value[1] <= 0) &&
      cofactors.some((value) => value[1] < 0))
  );
}

function representative(point: IGjkEnclosedVector): IAutoMovieVector3 {
  return {
    x: midpointGjkInterval(point[0]),
    y: midpointGjkInterval(point[1]),
    z: midpointGjkInterval(point[2]),
  };
}
