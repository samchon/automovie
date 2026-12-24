import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";
import { powBinary64 } from "../../binary64/binary64Operations";
import { weldDistance } from "../../mesh-topology/weldDistance";
import { dot as dotVector3 } from "../../vectors/vector3/dot";
import { GjkEnclosure } from "./GjkEnclosure";
import type { IGjkEnclosedVector } from "./IGjkEnclosedVector";
import type { IGjkInterval } from "./IGjkInterval";
import type { IGjkProofPair } from "./IGjkProofPair";
import type { IGjkSimplex } from "./IGjkSimplex";
import type { IGjkSupportProbe } from "./IGjkSupportProbe";
import { appendGjkSimplex } from "./appendGjkSimplex";
import { createGjkSimplex } from "./createGjkSimplex";
import { gjkZeroInterval } from "./gjkZeroInterval";
import { isGjkZeroInterval } from "./isGjkZeroInterval";
import { midpointGjkInterval } from "./midpointGjkInterval";
import { negateGjkInterval } from "./negateGjkInterval";
import { probeGjkExactCoords } from "./probeGjkExactCoords";
import { probeGjkExactScalar } from "./probeGjkExactScalar";
import { productGjkUpper } from "./productGjkUpper";
import { readGjkAdjacentDouble } from "./readGjkAdjacentDouble";
import { readGjkProductError } from "./readGjkProductError";
import { readGjkSumError } from "./readGjkSumError";
import { reduceGjkSimplex } from "./reduceGjkSimplex";
import { sumGjkUpper } from "./sumGjkUpper";
import { toGjkExactInterval } from "./toGjkExactInterval";
import { toGjkExactVector } from "./toGjkExactVector";
import { unresolvedGjkBound } from "./unresolvedGjkBound";

interface IExactCertifyWorkspace {
  readonly simplex: IGjkSimplex;
  readonly probeA: Float64Array;
  readonly probeB: Float64Array;
  readonly coords: Float64Array;
  readonly staged: Float64Array;
}

function createExactCertifyWorkspace(): IExactCertifyWorkspace {
  return {
    simplex: createGjkSimplex(true),
    probeA: new Float64Array(4),
    probeB: new Float64Array(4),
    coords: new Float64Array(24),
    staged: new Float64Array(24),
  };
}

const FAST_MIN: number = powBinary64(2, -450);
const FAST_MAX: number = powBinary64(2, 450);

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
  aCoords?: Float64Array,
  bCoords?: Float64Array,
  workspaceSlot?: { value: unknown },
): AutoMovieGeometryPhysicsGjkTypes.IBound {
  if (aCoords !== undefined && bCoords !== undefined) {
    return certifyExactCoords(
      aCoords,
      bCoords,
      radius,
      floor,
      seed,
      arithmetic,
      workspaceSlot,
    );
  }
  let lower: number = -Infinity;
  let upper: number = Infinity;
  let axis: IAutoMovieVector3 | undefined;
  let estimatedLower: number = 0;
  /** Metres that the coordinates read so far round to, at which the iteration ends. */
  let near: number = 0;
  const negDir: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  function settled(): boolean {
    return floor !== undefined && (lower >= floor || upper < floor);
  }
  function finish(): AutoMovieGeometryPhysicsGjkTypes.IBound {
    if (lower > upper) return unresolvedGjkBound();
    return lower > 0 ? { lower, upper, axis: axis! } : { lower, upper };
  }
  function retainUpper(coreUpper: number): void {
    const candidate: number = arithmetic.addUpper(coreUpper, -radius[0]);
    // Unbounded interval upper bound is represented as +/-Infinity.
    if (Math.abs(candidate) !== Infinity) upper = Math.min(upper, candidate);
  }
  function retainLower(projection: number, direction: IAutoMovieVector3): void {
    if (projection < 0 || projection === Infinity) return;
    const length: number = arithmetic.normUpperExact(
      direction.x,
      direction.y,
      direction.z,
    );
    if (length <= 0 || length === Infinity) return;
    const coreLower: number = arithmetic.divideLower(projection, length);
    const candidate: number = arithmetic.addLower(coreLower, -radius[1]);
    if (Math.abs(candidate) !== Infinity && candidate > lower) {
      lower = candidate;
      axis = direction;
    }
  }
  function pair(
    first: IGjkEnclosedVector,
    second: IGjkEnclosedVector,
  ): IGjkProofPair {
    const difference: IGjkEnclosedVector = arithmetic.difference(first, second);
    for (const point of [first, second])
      for (const [low, high] of point)
        near = Math.max(near, weldDistance(Math.abs(low)), weldDistance(Math.abs(high)));
    retainUpper(arithmetic.normUpper(difference));
    return { first, second, difference };
  }
  function support(
    direction: IAutoMovieVector3,
    length: number,
  ): IGjkProofPair {
    negDir.x = -direction.x;
    negDir.y = -direction.y;
    negDir.z = -direction.z;
    const first: IGjkSupportProbe =
      aCoords !== undefined
        ? probeGjkExactCoords(aCoords, negDir)
        : probe(a, negDir, arithmetic);
    const second: IGjkSupportProbe =
      bCoords !== undefined
        ? probeGjkExactCoords(bCoords, direction)
        : probe(b, direction, arithmetic);
    const projection: number = arithmetic.addLower(
      -first.maximum,
      -second.maximum,
    );
    retainLower(projection, direction);
    const selected: IGjkProofPair = pair(first.point, second.point);
    const diff: IGjkEnclosedVector = selected.difference;
    estimatedLower = Math.max(
      estimatedLower,
      (direction.x * midpointGjkInterval(diff[0]) +
        direction.y * midpointGjkInterval(diff[1]) +
        direction.z * midpointGjkInterval(diff[2])) /
        length,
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
      // Own squared direction norm can overflow binary64.
    if (length === Infinity || length <= near) {
        // The cores meet within rounding: the distance of the last combination
        // is a proof where exact membership of the origin is not.
      retainUpper(
        containsOrigin(simplex, arithmetic)
          ? 0
          : feasibleUpper(simplex, arithmetic),
      );
      return finish();
    }
    const next: IGjkProofPair = support(direction, length);
    if (
        settled() ||
        length - estimatedLower <= near
      ) {
      if (simplex.count > 1 && !settled())
          retainUpper(feasibleUpper(simplex, arithmetic));
      return finish();
    }
    const diff: IGjkEnclosedVector = next.difference;
    appendGjkSimplex(
      simplex,
      midpointGjkInterval(diff[0]),
      midpointGjkInterval(diff[1]),
      midpointGjkInterval(diff[2]),
      undefined,
      next,
    );
    const held: boolean = !reduceGjkSimplex(simplex);
    if (held) {
      if (containsOrigin(simplex, arithmetic)) {
        retainUpper(0);
        return finish();
      }
        // The origin lies within rounding of a face, so the nearest face
        // bounds the distance.
      if (!reduceGjkSimplex(simplex, true)) return finish();
    }
    const after: number =
        simplex.closestX * simplex.closestX +
        simplex.closestY * simplex.closestY +
        simplex.closestZ * simplex.closestZ;
    const stopped: boolean = held || after >= squared;
    if (
        stopped ||
        (floor !== undefined &&
          Math.sqrt(after) - radius[0] <= floor + weldDistance(Math.abs(floor)) + near)
      ) {
      retainUpper(feasibleUpper(simplex, arithmetic));
      if (settled()) return finish();
    }
    if (stopped) return finish();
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
  return magnitude >= FAST_MIN && magnitude <= FAST_MAX
    ? { x: axis.x, y: axis.y, z: axis.z }
    : { x: axis.x / magnitude, y: axis.y / magnitude, z: axis.z / magnitude };
}

/**
 * Evaluate the rounded reduction weights as exact nonnegative coefficients.
 *
 * Any nonnegative weights prove their own combination, so a weight that the
 * reducer's rounding left below zero counts as zero.
 */
function feasibleUpper(simplex: IGjkSimplex, arithmetic: GjkEnclosure): number {
  if (simplex.count === 1) return Infinity; // This vertex was already admitted.
  let sum: IGjkInterval = gjkZeroInterval;
  let point: IGjkEnclosedVector = [
    gjkZeroInterval,
    gjkZeroInterval,
    gjkZeroInterval,
  ];
  for (let i: number = 0; i < simplex.count; ++i) {
    const weight: number = Math.max(0, simplex.proof!.weights[i]!);
    // An overflowed weight proves nothing.
    if (weight === Infinity) return Infinity;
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
function containsOrigin(
  simplex: IGjkSimplex,
  arithmetic: GjkEnclosure,
): boolean {
  const points: IGjkEnclosedVector[] = [];
  for (let i: number = 0; i < simplex.count; ++i) {
    const point: IGjkEnclosedVector = simplex.proof!.pairs[i]!.difference;
    if (point.every(isGjkZeroInterval)) return true;
    points.push(point);
  }
  const [a, b, c, d] = points;
  if (b === undefined) return false;
  const ab: IGjkEnclosedVector = arithmetic.cross(a!, b);
  if (c === undefined)
    return ab.every(isGjkZeroInterval) &&
    arithmetic.dot(a!, b)[1] <= 0;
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

function certifyExactCoords(
  aCoords: Float64Array,
  bCoords: Float64Array,
  radius: IGjkInterval,
  floor: number | undefined,
  seed: IAutoMovieVector3 | undefined,
  arithmetic: GjkEnclosure,
  workspaceSlot?: { value: unknown },
): AutoMovieGeometryPhysicsGjkTypes.IBound {
  const radiusLo: number = radius[0];
  const radiusHi: number = radius[1];

  let lower: number = -Infinity;
  let upper: number = Infinity;
  let axisX: number = 0;
  let axisY: number = 0;
  let axisZ: number = 0;
  let hasAxis: boolean = false;
  let estimatedLower: number = 0;

  // Exact singleton path (spheres): preserves bit-exact binary-power bounds
  // without intermediate interval array allocations.
  if (aCoords.length === 3 && bCoords.length === 3) {
    const ax: number = aCoords[0]!;
    const ay: number = aCoords[1]!;
    const az: number = aCoords[2]!;
    const bx: number = bCoords[0]!;
    const by: number = bCoords[1]!;
    const bz: number = bCoords[2]!;
    const dxLo: number = addScalarLower(ax, -bx);
    const dxHi: number = addScalarUpper(ax, -bx);
    const dyLo: number = addScalarLower(ay, -by);
    const dyHi: number = addScalarUpper(ay, -by);
    const dzLo: number = addScalarLower(az, -bz);
    const dzHi: number = addScalarUpper(az, -bz);
    const coreUpper: number = normUpperPair(ax, ay, az, bx, by, bz, arithmetic);
    const candUpper: number = addScalarUpper(coreUpper, -radiusLo);
    if (Math.abs(candUpper) !== Infinity && candUpper < upper)
      upper = candUpper;

    if (seed !== undefined) {
      const mag: number = Math.max(
        Math.abs(seed.x),
        Math.abs(seed.y),
        Math.abs(seed.z),
      );
      if (mag !== 0) {
        const sdx: number =
          mag >= FAST_MIN && mag <= FAST_MAX ? seed.x : seed.x / mag;
        const sdy: number =
          mag >= FAST_MIN && mag <= FAST_MAX ? seed.y : seed.y / mag;
        const sdz: number =
          mag >= FAST_MIN && mag <= FAST_MAX ? seed.z : seed.z / mag;
        const proj: number = dotIntervalExactLower(
          dxLo,
          dxHi,
          dyLo,
          dyHi,
          dzLo,
          dzHi,
          sdx,
          sdy,
          sdz,
        );
        if (proj >= 0 && proj !== Infinity) {
          const len: number = normUpperExactScalar(sdx, sdy, sdz, arithmetic);
          if (len > 0 && len !== Infinity) {
            const coreLow: number = divScalarLower(proj, len);
            const candLow: number = addScalarLower(coreLow, -radiusHi);
            if (Math.abs(candLow) !== Infinity && candLow > lower) {
              lower = candLow;
              axisX = sdx;
              axisY = sdy;
              axisZ = sdz;
              hasAxis = true;
            }
          }
        }
        if (floor !== undefined && (lower >= floor || upper < floor)) {
          if (lower > upper) return unresolvedGjkBound();
          return lower > 0 && hasAxis
            ? { lower, upper, axis: { x: axisX, y: axisY, z: axisZ } }
            : { lower, upper };
        }
      }
    }

    const mx: number = intervalMid(dxLo, dxHi);
    const my: number = intervalMid(dyLo, dyHi);
    const mz: number = intervalMid(dzLo, dzHi);
    const mag: number = Math.max(Math.abs(mx), Math.abs(my), Math.abs(mz));
    let ddx: number = 1;
    let ddy: number = 0;
    let ddz: number = 0;
    if (mag !== 0) {
      if (mag >= FAST_MIN && mag <= FAST_MAX) {
        ddx = mx;
        ddy = my;
        ddz = mz;
      } else {
        ddx = mx / mag;
        ddy = my / mag;
        ddz = mz / mag;
      }
    }
    const proj: number = dotIntervalExactLower(
      dxLo,
      dxHi,
      dyLo,
      dyHi,
      dzLo,
      dzHi,
      ddx,
      ddy,
      ddz,
    );
    if (proj >= 0 && proj !== Infinity) {
      const len: number = normUpperExactScalar(ddx, ddy, ddz, arithmetic);
      if (len > 0 && len !== Infinity) {
        const coreLow: number = divScalarLower(proj, len);
        const candLow: number = addScalarLower(coreLow, -radiusHi);
        if (Math.abs(candLow) !== Infinity && candLow > lower) {
          lower = candLow;
          axisX = ddx;
          axisY = ddy;
          axisZ = ddz;
          hasAxis = true;
        }
      }
    }
    if (lower > upper) return unresolvedGjkBound();
    return lower > 0 && hasAxis
      ? { lower, upper, axis: { x: axisX, y: axisY, z: axisZ } }
      : { lower, upper };
  }

  let work: IExactCertifyWorkspace;
  if (workspaceSlot !== undefined) {
    if (workspaceSlot.value === undefined)
      workspaceSlot.value = createExactCertifyWorkspace();
    work = workspaceSlot.value as IExactCertifyWorkspace;
    const reused: IGjkSimplex = work.simplex;
    reused.count = 0;
    reused.keptCount = 0;
    reused.closestX = 0;
    reused.closestY = 0;
    reused.closestZ = 0;
  } else {
    work = createExactCertifyWorkspace();
  }
  const simplex: IGjkSimplex = work.simplex;
  const probeA: Float64Array = work.probeA;
  const probeB: Float64Array = work.probeB;
  const coords: Float64Array = work.coords;
  const staged: Float64Array = work.staged;

  let startAx: number;
  let startAy: number;
  let startAz: number;
  let startBx: number;
  let startBy: number;
  let startBz: number;

  let initDx: number = 0;
  let initDy: number = 0;
  let initDz: number = 0;
  let hasInit: boolean = false;
  if (seed !== undefined) {
    const mag: number = Math.max(
      Math.abs(seed.x),
      Math.abs(seed.y),
      Math.abs(seed.z),
    );
    if (mag !== 0) {
      hasInit = true;
      if (mag >= FAST_MIN && mag <= FAST_MAX) {
        initDx = seed.x;
        initDy = seed.y;
        initDz = seed.z;
      } else {
        initDx = seed.x / mag;
        initDy = seed.y / mag;
        initDz = seed.z / mag;
      }
    }
  }

  if (hasInit) {
    probeGjkExactScalar(aCoords, -initDx, -initDy, -initDz, probeA);
    probeGjkExactScalar(bCoords, initDx, initDy, initDz, probeB);
    const projection: number = addScalarLower(-probeA[3]!, -probeB[3]!);
    if (projection >= 0 && projection !== Infinity) {
      const len: number = normUpperExactScalar(
        initDx,
        initDy,
        initDz,
        arithmetic,
      );
      if (len > 0 && len !== Infinity) {
        const candLow: number = addScalarLower(
          divScalarLower(projection, len),
          -radiusHi,
        );
        if (Math.abs(candLow) !== Infinity && candLow > lower) {
          lower = candLow;
          axisX = initDx;
          axisY = initDy;
          axisZ = initDz;
          hasAxis = true;
        }
      }
    }
    startAx = probeA[0]!;
    startAy = probeA[1]!;
    startAz = probeA[2]!;
    startBx = probeB[0]!;
    startBy = probeB[1]!;
    startBz = probeB[2]!;
    const startUpper: number = addScalarUpper(
      normUpperPair(
        startAx,
        startAy,
        startAz,
        startBx,
        startBy,
        startBz,
        arithmetic,
      ),
      -radiusLo,
    );
    if (Math.abs(startUpper) !== Infinity && startUpper < upper)
        upper = startUpper;
    const initLen: number = Math.hypot(initDx, initDy, initDz);
    const est: number =
        (initDx * diffMid(startAx, startBx) +
          initDy * diffMid(startAy, startBy) +
          initDz * diffMid(startAz, startBz)) /
        initLen;
    if (est > estimatedLower) estimatedLower = est;
  } else {
    startAx = aCoords[0]!;
    startAy = aCoords[1]!;
    startAz = aCoords[2]!;
    startBx = bCoords[0]!;
    startBy = bCoords[1]!;
    startBz = bCoords[2]!;
    const startUpper: number = addScalarUpper(
      normUpperPair(
        startAx,
        startAy,
        startAz,
        startBx,
        startBy,
        startBz,
        arithmetic,
      ),
      -radiusLo,
    );
    if (Math.abs(startUpper) !== Infinity && startUpper < upper)
        upper = startUpper;
  }
  if (floor !== undefined && (lower >= floor || upper < floor)) {
    if (lower > upper) return unresolvedGjkBound();
    return lower > 0 && hasAxis
      ? { lower, upper, axis: { x: axisX, y: axisY, z: axisZ } }
      : { lower, upper };
  }

  /** Metres that the coordinates read so far round to, at which the iteration ends. */
  let near: number = weldDistance(
    Math.max(
      Math.abs(startAx), Math.abs(startAy), Math.abs(startAz),
      Math.abs(startBx), Math.abs(startBy), Math.abs(startBz),
    ),
  );
  let dirX: number = diffMid(startAx, startBx);
  let dirY: number = diffMid(startAy, startBy);
  let dirZ: number = diffMid(startAz, startBz);
  coords[0] = startAx;
  coords[1] = startAy;
  coords[2] = startAz;
  coords[3] = startBx;
  coords[4] = startBy;
  coords[5] = startBz;
  appendGjkSimplex(simplex, dirX, dirY, dirZ, undefined);
  let squared: number = dirX * dirX + dirY * dirY + dirZ * dirZ;
  const weights: Float64Array = simplex.proof!.weights;
  const kept: Int8Array = simplex.kept;

  for (;;) {
    const length: number = Math.sqrt(squared);
      // Own squared direction norm can overflow binary64.
    if (length === Infinity || length <= near) {
        // The cores meet within rounding: the distance of the last combination
        // is a proof where exact membership of the origin is not.
      const zUpper: number = addScalarUpper(
        checkContainsOrigin(simplex.count, coords, arithmetic)
          ? 0
          : feasibleUpperCoords(simplex.count, weights, coords, arithmetic),
        -radiusLo,
      );
      if (Math.abs(zUpper) !== Infinity && zUpper < upper) upper = zUpper;
      break;
    }
    probeGjkExactScalar(aCoords, -dirX, -dirY, -dirZ, probeA);
    probeGjkExactScalar(bCoords, dirX, dirY, dirZ, probeB);
    const projection: number = addScalarLower(-probeA[3]!, -probeB[3]!);
    if (projection >= 0 && projection !== Infinity) {
      const len: number = normUpperExactScalar(dirX, dirY, dirZ, arithmetic);
      if (len > 0 && len !== Infinity) {
        const candLow: number = addScalarLower(
          divScalarLower(projection, len),
          -radiusHi,
        );
        if (Math.abs(candLow) !== Infinity && candLow > lower) {
          lower = candLow;
          axisX = dirX;
          axisY = dirY;
          axisZ = dirZ;
          hasAxis = true;
        }
      }
    }
    const nAx: number = probeA[0]!;
    const nAy: number = probeA[1]!;
    const nAz: number = probeA[2]!;
    const nBx: number = probeB[0]!;
    const nBy: number = probeB[1]!;
    const nBz: number = probeB[2]!;
    near = Math.max(
      near,
      weldDistance(
        Math.max(Math.abs(nAx), Math.abs(nAy), Math.abs(nAz), Math.abs(nBx), Math.abs(nBy), Math.abs(nBz)),
      ),
    );
    const nDx: number = diffMid(nAx, nBx);
    const nDy: number = diffMid(nAy, nBy);
    const nDz: number = diffMid(nAz, nBz);
    const pairEstSq: number = nDx * nDx + nDy * nDy + nDz * nDz;
    if (
        pairEstSq === Infinity ||
        Math.sqrt(pairEstSq) - radiusLo <=
          upper + weldDistance(Math.abs(upper)) + near
      ) {
      const pairUpper: number = addScalarUpper(
        normUpperPair(nAx, nAy, nAz, nBx, nBy, nBz, arithmetic),
        -radiusLo,
      );
      if (Math.abs(pairUpper) !== Infinity && pairUpper < upper)
          upper = pairUpper;
    }
    const est: number = (dirX * nDx + dirY * nDy + dirZ * nDz) / length;
    if (est > estimatedLower) estimatedLower = est;
    if (
        (floor !== undefined && (lower >= floor || upper < floor)) ||
        length - estimatedLower <= near
      ) {
      if (
          simplex.count > 1 &&
          !(floor !== undefined && (lower >= floor || upper < floor))
        ) {
        const feasUpper: number = addScalarUpper(
          feasibleUpperCoords(simplex.count, weights, coords, arithmetic),
          -radiusLo,
        );
        if (Math.abs(feasUpper) !== Infinity && feasUpper < upper)
            upper = feasUpper;
      }
      break;
    }

    const slotOff: number = simplex.count * 6;
    coords[slotOff] = nAx;
    coords[slotOff + 1] = nAy;
    coords[slotOff + 2] = nAz;
    coords[slotOff + 3] = nBx;
    coords[slotOff + 4] = nBy;
    coords[slotOff + 5] = nBz;
    appendGjkSimplex(simplex, nDx, nDy, nDz, undefined);
    const held: boolean = !reduceGjkSimplex(simplex);
    if (held) {
      if (checkContainsOrigin(simplex.count, coords, arithmetic)) {
        const zUpper: number = addScalarUpper(0, -radiusLo);
        if (Math.abs(zUpper) !== Infinity && zUpper < upper) upper = zUpper;
        break;
      }
        // The origin lies within rounding of a face, so the nearest face
        // bounds the distance.
      if (!reduceGjkSimplex(simplex, true)) break;
    }
    const keptCount: number = simplex.count;
    for (let i: number = 0; i < keptCount; ++i) {
      const sOff: number = kept[i]! * 6;
      const dOff: number = i * 6;
      staged[dOff] = coords[sOff]!;
      staged[dOff + 1] = coords[sOff + 1]!;
      staged[dOff + 2] = coords[sOff + 2]!;
      staged[dOff + 3] = coords[sOff + 3]!;
      staged[dOff + 4] = coords[sOff + 4]!;
      staged[dOff + 5] = coords[sOff + 5]!;
    }
    for (let i: number = 0; i < keptCount * 6; ++i) coords[i] = staged[i]!;

    const cx: number = simplex.closestX;
    const cy: number = simplex.closestY;
    const cz: number = simplex.closestZ;
    const after: number = cx * cx + cy * cy + cz * cz;
    const stopped: boolean = held || after >= squared;
      // Certify the convex combination only when needed: on the final simplex
      // or when the reduced simplex may settle `upper < floor` early.
    if (
        stopped ||
        (floor !== undefined &&
          Math.sqrt(after) - radiusLo <= floor + weldDistance(Math.abs(floor)) + near)
      ) {
      const feasUpper: number = addScalarUpper(
        feasibleUpperCoords(keptCount, weights, coords, arithmetic),
        -radiusLo,
      );
      if (Math.abs(feasUpper) !== Infinity && feasUpper < upper)
          upper = feasUpper;
      if (floor !== undefined && (lower >= floor || upper < floor)) break;
    }
    if (stopped) break;
    dirX = cx;
    dirY = cy;
    dirZ = cz;
    squared = after;
  }
  if (lower > upper) return unresolvedGjkBound();
  return lower > 0 && hasAxis
    ? { lower, upper, axis: { x: axisX, y: axisY, z: axisZ } }
    : { lower, upper };
}

function addScalarLower(a: number, b: number): number {
  if (a === 0) return b;
  if (b === 0) return a;
  if (a === -b && Math.abs(a) === Infinity) return -Infinity;
  const value: number = a + b;
  // Own interval addition can overflow binary64 to +/-Infinity.
  if (Math.abs(value) === Infinity) return readGjkAdjacentDouble(value, false);
  return readGjkSumError(a, b, value) >= 0
    ? value
    : readGjkAdjacentDouble(value, false);
}

function addScalarUpper(a: number, b: number): number {
  if (a === 0) return b;
  if (b === 0) return a;
  if (a === -b && Math.abs(a) === Infinity) return Infinity;
  const value: number = a + b;
  // Own interval addition can overflow binary64 to +/-Infinity.
  if (Math.abs(value) === Infinity) return readGjkAdjacentDouble(value, true);
  return readGjkSumError(a, b, value) <= 0
    ? value
    : readGjkAdjacentDouble(value, true);
}

function mulScalarLower(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  if (a === 1 || b === 1 || a === -1 || b === -1) return a * b;
  const value: number = a * b;
  // Own interval product can overflow binary64 to +/-Infinity.
  if (Math.abs(value) === Infinity) return readGjkAdjacentDouble(value, false);
  return readGjkProductError(a, b, value) >= 0
    ? value
    : readGjkAdjacentDouble(value, false);
}

function mulScalarUpper(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  if (a === 1 || b === 1 || a === -1 || b === -1) return a * b;
  const value: number = a * b;
  // Own interval product can overflow binary64 to +/-Infinity.
  if (Math.abs(value) === Infinity) return readGjkAdjacentDouble(value, true);
  return readGjkProductError(a, b, value) <= 0
    ? value
    : readGjkAdjacentDouble(value, true);
}

function divScalarLower(numerator: number, positive: number): number {
  if (numerator === 0) return 0;
  if (positive <= 0 || positive === Infinity) return -Infinity;
  if (positive === 1) return numerator;
  const value: number = numerator / positive;
  // Own interval quotient can overflow binary64 to +/-Infinity.
  if (Math.abs(value) === Infinity) return readGjkAdjacentDouble(value, false);
  return productGjkUpper(value, positive, value * positive) <= numerator
    ? value
    : readGjkAdjacentDouble(value, false);
}

function divScalarUpper(numerator: number, positive: number): number {
  if (numerator === 0) return 0;
  if (positive <= 0 || positive === Infinity) return Infinity;
  if (positive === 1) return numerator;
  const value: number = numerator / positive;
  // Own interval quotient can overflow binary64 to +/-Infinity.
  if (Math.abs(value) === Infinity) return readGjkAdjacentDouble(value, true);
  return mulScalarLower(value, positive) >= numerator
    ? value
    : readGjkAdjacentDouble(value, true);
}

function intervalMid(lo: number, hi: number): number {
  const mid: number = lo + (hi - lo) / 2;
  // Own span subtraction `hi - lo` can overflow binary64 on wide intervals.
  return Math.abs(mid) !== Infinity ? mid : lo / 2 + hi / 2;
}

function dotIntervalExactLower(
  dxLo: number,
  dxHi: number,
  dyLo: number,
  dyHi: number,
  dzLo: number,
  dzHi: number,
  vx: number,
  vy: number,
  vz: number,
): number {
  const px: number =
    vx >= 0 ? mulScalarLower(dxLo, vx) : mulScalarLower(dxHi, vx);
  const py: number =
    vy >= 0 ? mulScalarLower(dyLo, vy) : mulScalarLower(dyHi, vy);
  const pz: number =
    vz >= 0 ? mulScalarLower(dzLo, vz) : mulScalarLower(dzHi, vz);
  return addScalarLower(addScalarLower(px, py), pz);
}

function diffMid(a: number, b: number): number {
  if (b === 0) return a;
  if (a === 0) return -b;
  const v: number = a + -b;
  // Own difference can overflow binary64 to +/-Infinity.
  if (Math.abs(v) === Infinity) return v;
  const err: number = readGjkSumError(a, -b, v);
  if (err === 0) return v;
  const lo: number = err > 0 ? v : readGjkAdjacentDouble(v, false);
  const hi: number = err > 0 ? readGjkAdjacentDouble(v, true) : v;
  const mid: number = lo + (hi - lo) / 2;
  return Math.abs(mid) !== Infinity ? mid : lo / 2 + hi / 2;
}

function diffMaxMag(a: number, b: number): number {
  if (b === 0) return Math.abs(a);
  if (a === 0) return Math.abs(-b);
  const v: number = a + -b;
  // Own difference can overflow binary64 to +/-Infinity.
  if (Math.abs(v) === Infinity) return Infinity;
  const err: number = readGjkSumError(a, -b, v);
  const lo: number = err >= 0 ? v : readGjkAdjacentDouble(v, false);
  const hi: number = err <= 0 ? v : readGjkAdjacentDouble(v, true);
  return Math.max(Math.abs(lo), Math.abs(hi));
}

function normUpperMagScalars(ax: number, ay: number, az: number): number {
  const largest: number = Math.max(ax, ay, az);
  if (largest === Infinity || largest === 0) return largest;
  const scale: number = largest < FAST_MIN || largest > FAST_MAX ? largest : 1;
  const sx: number = scale === 1 ? ax : divScalarUpper(ax, scale);
  const sy: number = scale === 1 ? ay : divScalarUpper(ay, scale);
  const sz: number = scale === 1 ? az : divScalarUpper(az, scale);
  const squared: number = sumGjkUpper(
    sumGjkUpper(
      productGjkUpper(sx, sx, sx * sx),
      productGjkUpper(sy, sy, sy * sy),
    ),
    productGjkUpper(sz, sz, sz * sz),
  );
  let length: number = Math.sqrt(squared);
  if (mulScalarLower(length, length) < squared) {
    length = readGjkAdjacentDouble(length, true);
    if (mulScalarLower(length, length) < squared) return Infinity;
  }
  return scale === 1 ? length : productGjkUpper(length, scale, length * scale);
}

function normUpperExactScalar(
  x: number,
  y: number,
  z: number,
  arithmetic: GjkEnclosure,
): number {
  const ax: number = Math.abs(x);
  const ay: number = Math.abs(y);
  const az: number = Math.abs(z);
  const largest: number = Math.max(ax, ay, az);
  if (largest === Infinity || largest === 0) return largest;
  if (largest < FAST_MIN || largest > FAST_MAX)
    return arithmetic.normUpper([
      [x, x],
      [y, y],
      [z, z],
    ]);
  const squared: number = sumGjkUpper(
    sumGjkUpper(
      productGjkUpper(ax, ax, ax * ax),
      productGjkUpper(ay, ay, ay * ay),
    ),
    productGjkUpper(az, az, az * az),
  );
  let length: number = Math.sqrt(squared);
  if (mulScalarLower(length, length) < squared) {
    length = readGjkAdjacentDouble(length, true);
    if (mulScalarLower(length, length) < squared) return Infinity;
  }
  return length;
}

function normUpperPair(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  arithmetic: GjkEnclosure,
): number {
  const sx: number = diffMaxMag(ax, bx);
  const sy: number = diffMaxMag(ay, by);
  const sz: number = diffMaxMag(az, bz);
  const largest: number = Math.max(sx, sy, sz);
  if (largest === Infinity || largest === 0) return largest;
  if (largest < FAST_MIN || largest > FAST_MAX) {
    return arithmetic.normUpper(
      arithmetic.difference(
        [
          [ax, ax],
          [ay, ay],
          [az, az],
        ],
        [
          [bx, bx],
          [by, by],
          [bz, bz],
        ],
      ),
    );
  }
  const squared: number = sumGjkUpper(
    sumGjkUpper(
      productGjkUpper(sx, sx, sx * sx),
      productGjkUpper(sy, sy, sy * sy),
    ),
    productGjkUpper(sz, sz, sz * sz),
  );
  let length: number = Math.sqrt(squared);
  if (mulScalarLower(length, length) < squared) {
    length = readGjkAdjacentDouble(length, true);
    if (mulScalarLower(length, length) < squared) return Infinity;
  }
  return length;
}

/**
 * Zero-allocation scalar certified upper bound on the convex combination of
 * packed simplex support pairs `(a_i - b_i)` weighted by `weights`, those
 * that rounding left below zero counting as zero.
 */
function feasibleUpperCoords(
  count: number,
  weights: Float64Array,
  coords: Float64Array,
  arithmetic: GjkEnclosure,
): number {
  if (count === 1) return Infinity;
  let sumLo: number = 0;
  let sumHi: number = 0;
  let pxLo: number = 0;
  let pxHi: number = 0;
  let pyLo: number = 0;
  let pyHi: number = 0;
  let pzLo: number = 0;
  let pzHi: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const w: number = Math.max(0, weights[i]!);
    if (w === Infinity) return Infinity;
    sumLo = addScalarLower(sumLo, w);
    sumHi = addScalarUpper(sumHi, w);
    if (w === 0) continue;
    const off: number = i * 6;
    const dxLo: number = addScalarLower(coords[off]!, -coords[off + 3]!);
    const dxHi: number = addScalarUpper(coords[off]!, -coords[off + 3]!);
    pxLo = addScalarLower(pxLo, mulScalarLower(dxLo, w));
    pxHi = addScalarUpper(pxHi, mulScalarUpper(dxHi, w));

    const dyLo: number = addScalarLower(coords[off + 1]!, -coords[off + 4]!);
    const dyHi: number = addScalarUpper(coords[off + 1]!, -coords[off + 4]!);
    pyLo = addScalarLower(pyLo, mulScalarLower(dyLo, w));
    pyHi = addScalarUpper(pyHi, mulScalarUpper(dyHi, w));

    const dzLo: number = addScalarLower(coords[off + 2]!, -coords[off + 5]!);
    const dzHi: number = addScalarUpper(coords[off + 2]!, -coords[off + 5]!);
    pzLo = addScalarLower(pzLo, mulScalarLower(dzLo, w));
    pzHi = addScalarUpper(pzHi, mulScalarUpper(dzHi, w));
  }
  if (sumLo <= 0 || sumHi === Infinity) return Infinity;
  const ax: number = divScalarUpper(
    Math.max(Math.abs(pxLo), Math.abs(pxHi)),
    sumLo,
  );
  const ay: number = divScalarUpper(
    Math.max(Math.abs(pyLo), Math.abs(pyHi)),
    sumLo,
  );
  const az: number = divScalarUpper(
    Math.max(Math.abs(pzLo), Math.abs(pzHi)),
    sumLo,
  );
  const largest: number = Math.max(ax, ay, az);
  if (largest >= FAST_MIN && largest <= FAST_MAX)
    return normUpperMagScalars(ax, ay, az);
  if (largest === Infinity || largest === 0) return largest;
  const iSum: IGjkInterval = [sumLo, sumHi];
  return arithmetic.normUpper([
    arithmetic.divide([pxLo, pxHi], iSum),
    arithmetic.divide([pyLo, pyHi], iSum),
    arithmetic.divide([pzLo, pzHi], iSum),
  ]);
}

function checkContainsOrigin(
  count: number,
  coords: Float64Array,
  arithmetic: GjkEnclosure,
): boolean {
  const diffs: IGjkEnclosedVector[] = [];
  for (let i: number = 0; i < count; ++i) {
    const off: number = i * 6;
    const diff: IGjkEnclosedVector = arithmetic.difference(
      [
        [coords[off]!, coords[off]!],
        [coords[off + 1]!, coords[off + 1]!],
        [coords[off + 2]!, coords[off + 2]!],
      ],
      [
        [coords[off + 3]!, coords[off + 3]!],
        [coords[off + 4]!, coords[off + 4]!],
        [coords[off + 5]!, coords[off + 5]!],
      ],
    );
    if (diff.every(isGjkZeroInterval)) return true;
    diffs.push(diff);
  }
  const [a, b, c, d] = diffs;
  if (b === undefined) return false;
  const ab: IGjkEnclosedVector = arithmetic.cross(a!, b);
  if (c === undefined)
    return ab.every(isGjkZeroInterval) && arithmetic.dot(a!, b)[1] <= 0;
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
