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

// Re-entrancy-guarded overwritten certified GJK simplex workspaces; nested
// calls allocate fresh so concurrent/re-entrant probes never alias.
let sharedCertifySimplex: IGjkSimplex | undefined = createGjkSimplex(true);
let sharedExactWork: IExactCertifyWorkspace | undefined =
  createExactCertifyWorkspace();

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
): AutoMovieEnginePhysicsGjkTypes.IBound {
  if (aCoords !== undefined && bCoords !== undefined) {
    return certifyExactCoords(
      aCoords,
      bCoords,
      radius,
      floor,
      seed,
      arithmetic,
    );
  }
  let lower: number = -Infinity;
  let upper: number = Infinity;
  let axis: IAutoMovieVector3 | undefined;
  let estimatedLower: number = 0;
  const negDir: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  function settled(): boolean {
    return floor !== undefined && (lower >= floor || upper < floor);
  }
  function finish(): AutoMovieEnginePhysicsGjkTypes.IBound {
    if (lower > upper) return unresolvedGjkBound();
    return lower > 0 ? { lower, upper, axis: axis! } : { lower, upper };
  }
  function retainUpper(coreUpper: number): void {
    const candidate: number = arithmetic.addUpper(coreUpper, -radius[0]);
    if (Number.isFinite(candidate)) upper = Math.min(upper, candidate);
  }
  function retainLower(projection: number, direction: IAutoMovieVector3): void {
    if (projection < 0 || !Number.isFinite(projection)) return;
    const length: number = arithmetic.normUpperExact(
      direction.x,
      direction.y,
      direction.z,
    );
    if (!(length > 0) || !Number.isFinite(length)) return;
    const coreLower: number = arithmetic.divideLower(projection, length);
    const candidate: number = arithmetic.addLower(coreLower, -radius[1]);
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
  const borrowed: IGjkSimplex | undefined = sharedCertifySimplex;
  sharedCertifySimplex = undefined;
  const simplex: IGjkSimplex = borrowed ?? createGjkSimplex(true);
  simplex.count = 0;
  try {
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
      const diff: IGjkEnclosedVector = next.difference;
      appendGjkSimplex(
        simplex,
        midpointGjkInterval(diff[0]),
        midpointGjkInterval(diff[1]),
        midpointGjkInterval(diff[2]),
        undefined,
        next,
      );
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
  } finally {
    if (borrowed !== undefined) {
      borrowed.count = 0;
      borrowed.sources.length = 0;
      borrowed.stagedSources.length = 0;
      borrowed.proof!.pairs.length = 0;
      borrowed.proof!.staged.length = 0;
      sharedCertifySimplex = borrowed;
    }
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

function certifyExactCoords(
  aCoords: Float64Array,
  bCoords: Float64Array,
  radius: IGjkInterval,
  floor: number | undefined,
  seed: IAutoMovieVector3 | undefined,
  arithmetic: GjkEnclosure,
): AutoMovieEnginePhysicsGjkTypes.IBound {
  const radiusLo: number = radius[0];
  const radiusHi: number = radius[1];

  let lower: number = -Infinity;
  let upper: number = Infinity;
  let axisX: number = 0;
  let axisY: number = 0;
  let axisZ: number = 0;
  let hasAxis: boolean = false;
  let estimatedLower: number = 0;

  function settled(): boolean {
    return floor !== undefined && (lower >= floor || upper < floor);
  }
  function finish(): AutoMovieEnginePhysicsGjkTypes.IBound {
    if (lower > upper) return unresolvedGjkBound();
    return lower > 0 && hasAxis
      ? { lower, upper, axis: { x: axisX, y: axisY, z: axisZ } }
      : { lower, upper };
  }
  function retainUpperExact(coreUpper: number): void {
    const candidate: number = arithmetic.addUpper(coreUpper, -radiusLo);
    if (Number.isFinite(candidate)) upper = Math.min(upper, candidate);
  }
  function retainLowerExact(
    projection: number,
    dx: number,
    dy: number,
    dz: number,
  ): void {
    if (projection < 0 || !Number.isFinite(projection)) return;
    const length: number = arithmetic.normUpperExact(dx, dy, dz);
    if (!(length > 0) || !Number.isFinite(length)) return;
    const coreLower: number = arithmetic.divideLower(projection, length);
    const candidate: number = arithmetic.addLower(coreLower, -radiusHi);
    if (Number.isFinite(candidate) && candidate > lower) {
      lower = candidate;
      axisX = dx;
      axisY = dy;
      axisZ = dz;
      hasAxis = true;
    }
  }

  // Exact singleton path (spheres): preserves bit-exact binary-power bounds.
  if (aCoords.length === 3 && bCoords.length === 3) {
    const first: IGjkEnclosedVector = [
      [aCoords[0]!, aCoords[0]!],
      [aCoords[1]!, aCoords[1]!],
      [aCoords[2]!, aCoords[2]!],
    ];
    const second: IGjkEnclosedVector = [
      [bCoords[0]!, bCoords[0]!],
      [bCoords[1]!, bCoords[1]!],
      [bCoords[2]!, bCoords[2]!],
    ];
    const diff: IGjkEnclosedVector = arithmetic.difference(first, second);
    retainUpperExact(arithmetic.normUpper(diff));
    const initial: IAutoMovieVector3 | undefined =
      seed === undefined ? undefined : scaledDirection(seed);
    if (initial !== undefined) {
      retainLowerExact(
        arithmetic.dot(diff, toGjkExactVector(initial))[0],
        initial.x,
        initial.y,
        initial.z,
      );
      if (settled()) return finish();
    }
    const direction: IAutoMovieVector3 = scaledDirection(
      representative(diff),
    ) ?? { x: 1, y: 0, z: 0 };
    retainLowerExact(
      arithmetic.dot(diff, toGjkExactVector(direction))[0],
      direction.x,
      direction.y,
      direction.z,
    );
    return finish();
  }

  function diffMid(a: number, b: number): number {
    if (b === 0) return a;
    if (a === 0) return -b;
    const v: number = a + -b;
    if (!Number.isFinite(v)) return v;
    const err: number = readGjkSumError(a, -b, v);
    if (err === 0) return v;
    const lo: number = err > 0 ? v : readGjkAdjacentDouble(v, false);
    const hi: number = err > 0 ? readGjkAdjacentDouble(v, true) : v;
    const mid: number = lo + (hi - lo) / 2;
    return Number.isFinite(mid) ? mid : lo / 2 + hi / 2;
  }

  function diffMaxMag(a: number, b: number): number {
    if (b === 0) return Math.abs(a);
    if (a === 0) return Math.abs(-b);
    const v: number = a + -b;
    if (!Number.isFinite(v)) return Infinity;
    const err: number = readGjkSumError(a, -b, v);
    const lo: number = err >= 0 ? v : readGjkAdjacentDouble(v, false);
    const hi: number = err <= 0 ? v : readGjkAdjacentDouble(v, true);
    return Math.max(Math.abs(lo), Math.abs(hi));
  }

  function normUpperPair(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
  ): number {
    const sx: number = diffMaxMag(ax, bx);
    const sy: number = diffMaxMag(ay, by);
    const sz: number = diffMaxMag(az, bz);
    const largest: number = Math.max(sx, sy, sz);
    if (!Number.isFinite(largest) || largest === 0) return largest;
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
    const sqCheck: number = length * length;
    const prodLo: number =
      length === 0 || length === 1 || length === -1
        ? sqCheck
        : readGjkProductError(length, length, sqCheck) >= 0
          ? sqCheck
          : readGjkAdjacentDouble(sqCheck, false);
    if (!(prodLo >= squared)) {
      length = readGjkAdjacentDouble(length, true);
      const sqCheck2: number = length * length;
      const prodLo2: number =
        readGjkProductError(length, length, sqCheck2) >= 0
          ? sqCheck2
          : readGjkAdjacentDouble(sqCheck2, false);
      if (!(prodLo2 >= squared)) return Infinity;
    }
    return length;
  }

  function feasibleUpperCoords(
    count: number,
    weights: Float64Array,
    coords: Float64Array,
  ): number {
    if (count === 1) return Infinity;
    let iSum: IGjkInterval = gjkZeroInterval;
    let point: IGjkEnclosedVector = [
      gjkZeroInterval,
      gjkZeroInterval,
      gjkZeroInterval,
    ];
    for (let i: number = 0; i < count; ++i) {
      const w: number = weights[i]!;
      if (w < 0 || w === Infinity) return Infinity;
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
      const coeff: IGjkInterval = toGjkExactInterval(w);
      iSum = arithmetic.add(iSum, coeff);
      point = arithmetic.vectorSum(point, arithmetic.scale(diff, coeff));
    }
    if (iSum[0] <= 0) return Infinity;
    return arithmetic.normUpper([
      arithmetic.divide(point[0], iSum),
      arithmetic.divide(point[1], iSum),
      arithmetic.divide(point[2], iSum),
    ]);
  }

  function checkContainsOrigin(count: number, coords: Float64Array): boolean {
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

  const borrowed: IExactCertifyWorkspace | undefined = sharedExactWork;
  sharedExactWork = undefined;
  const work: IExactCertifyWorkspace = borrowed ?? createExactCertifyWorkspace();
  const simplex: IGjkSimplex = work.simplex;
  const probeA: Float64Array = work.probeA;
  const probeB: Float64Array = work.probeB;
  const coords: Float64Array = work.coords;
  const staged: Float64Array = work.staged;
  simplex.count = 0;

  try {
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
      const projection: number = arithmetic.addLower(-probeA[3]!, -probeB[3]!);
      retainLowerExact(projection, initDx, initDy, initDz);
      startAx = probeA[0]!;
      startAy = probeA[1]!;
      startAz = probeA[2]!;
      startBx = probeB[0]!;
      startBy = probeB[1]!;
      startBz = probeB[2]!;
      retainUpperExact(
        normUpperPair(startAx, startAy, startAz, startBx, startBy, startBz),
      );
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
      retainUpperExact(
        normUpperPair(startAx, startAy, startAz, startBx, startBy, startBz),
      );
    }
    if (settled()) return finish();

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
      if (!Number.isFinite(length) || length <= gjkZeroDistance) {
        if (checkContainsOrigin(simplex.count, coords)) retainUpperExact(0);
        return finish();
      }
      probeGjkExactScalar(aCoords, -dirX, -dirY, -dirZ, probeA);
      probeGjkExactScalar(bCoords, dirX, dirY, dirZ, probeB);
      const projection: number = arithmetic.addLower(-probeA[3]!, -probeB[3]!);
      retainLowerExact(projection, dirX, dirY, dirZ);
      const nAx: number = probeA[0]!;
      const nAy: number = probeA[1]!;
      const nAz: number = probeA[2]!;
      const nBx: number = probeB[0]!;
      const nBy: number = probeB[1]!;
      const nBz: number = probeB[2]!;
      retainUpperExact(normUpperPair(nAx, nAy, nAz, nBx, nBy, nBz));
      const nDx: number = diffMid(nAx, nBx);
      const nDy: number = diffMid(nAy, nBy);
      const nDz: number = diffMid(nAz, nBz);
      const est: number = (dirX * nDx + dirY * nDy + dirZ * nDz) / length;
      if (est > estimatedLower) estimatedLower = est;
      if (settled() || length - estimatedLower <= gjkConvergenceGap)
        return finish();

      const slotOff: number = simplex.count * 6;
      coords[slotOff] = nAx;
      coords[slotOff + 1] = nAy;
      coords[slotOff + 2] = nAz;
      coords[slotOff + 3] = nBx;
      coords[slotOff + 4] = nBy;
      coords[slotOff + 5] = nBz;
      appendGjkSimplex(simplex, nDx, nDy, nDz, undefined);
      if (!reduceGjkSimplex(simplex)) {
        if (checkContainsOrigin(simplex.count, coords)) retainUpperExact(0);
        return finish();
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

      retainUpperExact(feasibleUpperCoords(keptCount, weights, coords));
      if (settled()) return finish();
      const cx: number = simplex.closestX;
      const cy: number = simplex.closestY;
      const cz: number = simplex.closestZ;
      const after: number = cx * cx + cy * cy + cz * cz;
      if (!(after < squared)) return finish();
      dirX = cx;
      dirY = cy;
      dirZ = cz;
      squared = after;
    }
  } finally {
    if (borrowed !== undefined) {
      borrowed.simplex.count = 0;
      borrowed.simplex.sources.length = 0;
      borrowed.simplex.stagedSources.length = 0;
      sharedExactWork = borrowed;
    }
  }
}
