import type {
  IAutoMovieProjectileFirstContact,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionInterval,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import type { AutoMovieEnginePhysicalProjectile } from "../../physics/AutoMovieEnginePhysicalProjectile";
import {
  toMotionKeyFraction,
  addMotionKeyFractions,
  scaleMotionKeyFraction,
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
  divideMotionKeyFractions,
  compareMotionKeyFractions,
  roundMotionKeyFraction,
  maxMotionKeyFraction,
  absMotionKeyFraction,
  sqrtMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";

/**
 * Find the first contact of a prepared point or sphere with fixed planes.
 *
 * Pass colliders from {@link planeCollider}. Project the trajectory onto
 * each stored unit normal and solve its signed gap. The query reports initial overlap
 * or touch and retains isolated representable tangencies. An opening
 * departure at an already resolved touch suppresses just that episode.
 * A `resolution` refusal means the first witness or its order is unproved.
 * A successful null means the owned window has no fresh contact.
 */
export function findFirstProjectilePlaneContact(
  flight: AutoMovieEngineMotionBallistic.IFlightLeg,
  colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
  options: AutoMovieEnginePhysicalProjectile.IPlaneContactOptions,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEnginePhysicalProjectile.IPlaneContact | null>
  | IAutoMovieEngineRefusal<AutoMovieEnginePhysicalProjectile.PlaneContactRefusal> {
  const { start, end: requested }: IAutoMovieMotionInterval = options.window;
  const end: number = Math.min(requested, flight.interval.end);
  if (start < flight.interval.start || requested < start || start > end)
    return refusePlaneContact(
      "span",
      "window.start",
      start,
      "Search a forward window covered by the leg.",
    );
  const includeEnd: boolean =
    options.includeEnd === true && end === requested;
  const departing: number | undefined = options.departing;
  if (
    departing !== undefined &&
    !(
      Number.isInteger(departing) &&
      departing >= 0 &&
      departing < colliders.length
    )
  )
    return refusePlaneContact(
      "departure",
      "departing",
      departing,
      "Give the input slot of the resolved touch.",
    );
  if (start === end && !includeEnd) return { success: true, value: null };

  const begin: IMotionKeyFraction = toMotionKeyFraction(start);
  const close: IMotionKeyFraction = toMotionKeyFraction(end);
  const radius: IMotionKeyFraction = toMotionKeyFraction(flight.radius);
  const trajectory: IPlaneTrajectory = {
    origin: planeVector(flight.origin),
    velocity: planeVector(flight.velocity),
    gravity: planeVector(flight.gravity),
  };
  const candidates: IPlaneCandidate[] = [];
  let first: IPlaneCandidate | undefined;
  for (let slot: number = 0; slot < colliders.length; ++slot) {
    const { id, plane }: IAutoMovieProjectileFirstContact.ICollider =
      colliders[slot]!;
    if (
      plane === undefined ||
      AutoMovieEngineVector3.length(plane.normal) === 0
    )
      return refusePlaneContact(
        "shape",
        `colliders[${slot}]`,
        slot,
        "Bind a fixed plane with a nonzero outward normal.",
      );
    const gap: IPlaneGap = planeGap(trajectory, plane, radius);
    const initial: bigint = valueAt(gap, begin).numerator;
    let crossing: IPlaneCrossing | undefined;
    if (slot === departing && initial <= 0n) {
      const slope: IMotionKeyFraction = addMotionKeyFractions(
        gap.linear,
        scaleMotionKeyFraction(multiplyMotionKeyFractions(gap.quadratic, begin), 2n),
      );
      if (
        initial < 0n ||
        slope.numerator < 0n ||
        (slope.numerator === 0n && gap.quadratic.numerator <= 0n)
      )
        return refusePlaneContact(
          "departure",
          `colliders[${slot}]`,
          start,
          "Supply an exact initial touch with an opening normal trajectory.",
        );
      if (gap.quadratic.numerator < 0n)
        crossing = rationalPlaneRoot(
          subtractMotionKeyFractions(
            divideMotionKeyFractions(scaleMotionKeyFraction(gap.linear, -1n), gap.quadratic),
            begin,
          ),
          "entry",
          begin,
          close,
          includeEnd,
        );
    } else if (initial <= 0n) {
      crossing = {
        type: initial < 0n ? "overlap" : "touch",
        bracket: { start, end: start },
      };
    } else if (start < end) {
      crossing = enteringPlaneRoot(gap, begin, close, start, end, includeEnd);
    }
    if (crossing === undefined) continue;
    const candidate: IPlaneCandidate = { ...crossing, slot, id, plane, gap };
    candidates.push(candidate);
    if (
      first === undefined ||
      candidate.bracket.end < first.bracket.end ||
      (candidate.bracket.end === first.bracket.end &&
        candidate.bracket.start < first.bracket.start)
    )
      first = candidate;
  }
  if (first === undefined) return { success: true, value: null };

  for (const candidate of candidates) {
    if (candidate === first || first.bracket.end < candidate.bracket.start)
      continue;
    if (
      first.bracket.end === candidate.bracket.start &&
      (first.bracket.start < first.bracket.end ||
        candidate.bracket.start < candidate.bracket.end)
    )
      continue;
    if (
      candidate.bracket.start === first.bracket.start &&
      candidate.bracket.end === first.bracket.end &&
      (first.bracket.start === first.bracket.end ||
        samePlaneGap(first.gap, candidate.gap))
    ) {
      if (candidate.slot < first.slot) first = candidate;
      continue;
    }
    return refusePlaneContact(
      "resolution",
      `colliders[${candidate.slot}]`,
      candidate.bracket.end,
      "Separate the first-contact times at binary64 resolution.",
    );
  }
  const time: number = first.bracket.end;
  const gap: IMotionKeyFraction = valueAt(
    first.gap,
    toMotionKeyFraction(time),
  );
  if (gap.numerator > 0n || (time === end && !includeEnd))
    return refusePlaneContact(
      "resolution",
      `colliders[${first.slot}]`,
      time,
      "Provide scope and geometry with a representable contact witness.",
    );
  const before: AutoMovieEngineMotionBallistic.IFlightLegState =
    flight.at(time);
  const height: IMotionKeyFraction = first.gap.height(
    before.position,
  );
  if (compareMotionKeyFractions(height, radius) > 0)
    return refusePlaneContact(
      "resolution",
      `colliders[${first.slot}]`,
      time,
      "Use geometry whose sampled state preserves contact at the witness second.",
    );
  const distance: number = roundMotionKeyFraction(height);
  return {
    success: true,
    value: {
      type: first.type,
      time,
      bracket: first.bracket,
      collider: first.slot,
      id: first.id,
      before,
      witness: {
        distance,
        point: AutoMovieEngineVector3.addScaled(
          before.position,
          first.plane.normal,
          -distance,
        ),
        normal: { ...first.plane.normal },
      },
    },
  };
}

/** Signed distance polynomial to the plane, offset by the sphere radius. */
interface IPlaneGap {
  readonly quadratic: IMotionKeyFraction;
  readonly linear: IMotionKeyFraction;
  readonly constant: IMotionKeyFraction;
  height(point: Readonly<IAutoMovieVector3>): IMotionKeyFraction;
}

/** Exact coordinates of a point or a vector for a plane projection. */
interface IPlaneVector {
  readonly x: IMotionKeyFraction;
  readonly y: IMotionKeyFraction;
  readonly z: IMotionKeyFraction;
}

interface IPlaneTrajectory {
  readonly origin: IPlaneVector;
  readonly velocity: IPlaneVector;
  readonly gravity: IPlaneVector;
}

interface IPlaneCrossing {
  readonly type: AutoMovieEnginePhysicalProjectile.IPlaneContact["type"];
  readonly bracket: IAutoMovieMotionInterval;
}

interface IPlaneCandidate extends IPlaneCrossing {
  readonly slot: number;
  readonly id: string;
  readonly plane: IAutoMovieProjectileFirstContact.IPlane;
  readonly gap: IPlaneGap;
}

function refusePlaneContact(
  type: AutoMovieEnginePhysicalProjectile.PlaneContactRefusal,
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<AutoMovieEnginePhysicalProjectile.PlaneContactRefusal> {
  return { success: false, type, axis, value, feasible: null, fix };
}

/** Project the leg and plane point onto the bound normal once. */
function planeGap(
  flight: IPlaneTrajectory,
  plane: IAutoMovieProjectileFirstContact.IPlane,
  radius: IMotionKeyFraction,
): IPlaneGap {
  const { x, y, z }: IPlaneVector = planeVector(plane.normal);
  function project(v: IPlaneVector): IMotionKeyFraction {
    return addMotionKeyFractions(
      addMotionKeyFractions(multiplyMotionKeyFractions(x, v.x), multiplyMotionKeyFractions(y, v.y)),
      multiplyMotionKeyFractions(z, v.z),
    );
  }
  // Jolt 7f019b73, CastSphereVsTriangles.cpp, tests signed height against
  // radius and intersects the linear cast. Gravity adds the quadratic term.
  const surface: IMotionKeyFraction = project(
    planeVector(plane.point),
  );
  return {
    quadratic: scaleMotionKeyFraction(project(flight.gravity), 1n, 2n),
    linear: project(flight.velocity),
    constant: subtractMotionKeyFractions(
      subtractMotionKeyFractions(project(flight.origin), surface),
      radius,
    ),
    height: (point: Readonly<IAutoMovieVector3>): IMotionKeyFraction =>
      subtractMotionKeyFractions(project(planeVector(point)), surface),
  };
}

function planeVector(v: Readonly<IAutoMovieVector3>): IPlaneVector {
  return {
    x: toMotionKeyFraction(v.x),
    y: toMotionKeyFraction(v.y),
    z: toMotionKeyFraction(v.z),
  };
}

function valueAt(gap: IPlaneGap, time: IMotionKeyFraction): IMotionKeyFraction {
  return addMotionKeyFractions(
    multiplyMotionKeyFractions(
      addMotionKeyFractions(multiplyMotionKeyFractions(gap.quadratic, time), gap.linear),
      time,
    ),
    gap.constant,
  );
}

function samePlaneGap(a: IPlaneGap, b: IPlaneGap): boolean {
  return (
    compareMotionKeyFractions(a.quadratic, b.quadratic) === 0 &&
    compareMotionKeyFractions(a.linear, b.linear) === 0 &&
    compareMotionKeyFractions(a.constant, b.constant) === 0
  );
}

/** A rational root can be rounded directly in both directions. */
function rationalPlaneRoot(
  root: IMotionKeyFraction,
  type: "entry" | "tangent",
  begin: IMotionKeyFraction,
  close: IMotionKeyFraction,
  includeEnd: boolean,
): IPlaneCrossing | undefined {
  const right: number = compareMotionKeyFractions(root, close);
  if (
    compareMotionKeyFractions(root, begin) <= 0 ||
    right > 0 ||
    (right === 0 && !includeEnd)
  )
    return undefined;
  return {
    type,
    bracket: { start: roundMotionKeyFraction(root, -1), end: roundMotionKeyFraction(root, 1) },
  };
}

/** Select the descending root or an isolated tangent from positive clearance. */
function enteringPlaneRoot(
  gap: IPlaneGap,
  begin: IMotionKeyFraction,
  close: IMotionKeyFraction,
  start: number,
  end: number,
  includeEnd: boolean,
): IPlaneCrossing | undefined {
  const { quadratic: a, linear: b, constant: c }: IPlaneGap = gap;
  if (a.numerator === 0n)
    return b.numerator >= 0n
      ? undefined
      : rationalPlaneRoot(
          divideMotionKeyFractions(scaleMotionKeyFraction(c, -1n), b),
          "entry",
          begin,
          close,
          includeEnd,
        );
  const discriminant: IMotionKeyFraction = subtractMotionKeyFractions(
    multiplyMotionKeyFractions(b, b),
    scaleMotionKeyFraction(multiplyMotionKeyFractions(a, c), 4n),
  );
  if (discriminant.numerator < 0n) return undefined;
  if (discriminant.numerator === 0n)
    return rationalPlaneRoot(
      divideMotionKeyFractions(scaleMotionKeyFraction(b, -1n), scaleMotionKeyFraction(a, 2n)),
      "tangent",
      begin,
      close,
      includeEnd,
    );

  // The descending root obeys 2at + b = -sqrt(discriminant). Comparing
  // on the negative branch by squared magnitude keeps window tests exact.
  const sign: number = a.numerator > 0n ? 1 : -1;
  const twice: IMotionKeyFraction = scaleMotionKeyFraction(a, 2n);
  function compare(time: IMotionKeyFraction): number {
    const reduced: IMotionKeyFraction = addMotionKeyFractions(
      multiplyMotionKeyFractions(twice, time),
      b,
    );
    return reduced.numerator >= 0n
      ? sign
      : sign *
          compareMotionKeyFractions(discriminant, multiplyMotionKeyFractions(reduced, reduced));
  }
  if (compare(begin) >= 0) return undefined;
  const closing: number = compare(close);
  if (closing < 0 || (closing === 0 && !includeEnd)) return undefined;
  if (closing === 0) return { type: "entry", bracket: { start: end, end } };

  // Press et al., Numerical Recipes §5.6, chooses q without subtracting
  // near-equal terms. Use the estimate only to seed the exact comparison.
  const scale: IMotionKeyFraction = maxMotionKeyFraction(
    absMotionKeyFraction(a),
    maxMotionKeyFraction(absMotionKeyFraction(b), absMotionKeyFraction(c)),
  );
  const linear: number = roundMotionKeyFraction(divideMotionKeyFractions(b, scale));
  const radical: number = sqrtMotionKeyFraction(
    divideMotionKeyFractions(discriminant, multiplyMotionKeyFractions(scale, scale)),
    0,
  );
  const q: number = -(linear + (b.numerator >= 0n ? radical : -radical)) / 2;
  const estimate: number =
    b.numerator >= 0n
      ? q / roundMotionKeyFraction(divideMotionKeyFractions(a, scale))
      : roundMotionKeyFraction(divideMotionKeyFractions(c, scale)) / q;
  const bracket: IAutoMovieMotionInterval = bracketPlaneRoot(
    compare,
    estimate,
    start,
    end,
  );
  return { type: "entry", bracket };
}

/** Enclose a root between adjacent nonnegative binary64 seconds. */
function bracketPlaneRoot(
  compare: (t: IMotionKeyFraction) => number,
  estimate: number,
  start: number,
  end: number,
): IAutoMovieMotionInterval {
  const view: DataView = new DataView(new ArrayBuffer(8));
  function bits(t: number): bigint {
    view.setFloat64(0, t === 0 ? 0 : t);
    return view.getBigUint64(0);
  }
  function seconds(binary: bigint): number {
    view.setBigUint64(0, binary);
    return view.getFloat64(0);
  }
  let low: bigint = bits(start);
  let high: bigint = bits(end);
  if (start < estimate && estimate < end) {
    const order: number = compare(toMotionKeyFraction(estimate));
    if (order === 0) return { start: estimate, end: estimate };
    const candidate: bigint = bits(estimate);
    const neighboring: bigint = candidate + (order < 0 ? 1n : -1n);
    const neighbor: number = seconds(neighboring);
    const other: number = compare(toMotionKeyFraction(neighbor));
    if (other === 0) return { start: neighbor, end: neighbor };
    if (order !== other)
      return order < 0
        ? { start: estimate, end: neighbor }
        : { start: neighbor, end: estimate };
    if (order < 0) low = neighboring;
    else high = neighboring;
  }
  while (high - low > 1n) {
    const middle: bigint = (low + high) >> 1n;
    const time: number = seconds(middle);
    const order: number = compare(toMotionKeyFraction(time));
    if (order === 0) return { start: time, end: time };
    if (order < 0) low = middle;
    else high = middle;
  }
  return { start: seconds(low), end: seconds(high) };
}
