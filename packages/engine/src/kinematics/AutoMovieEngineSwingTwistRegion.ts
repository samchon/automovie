import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieSwingTwistBasis,
  IAutoMovieSwingTwistRegion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineKinematics } from "./AutoMovieEngineKinematics";
import { AutoMovieEngineSwingTwistBasis } from "./AutoMovieEngineSwingTwistBasis";
import type { ISwingTwistReachBound } from "../internal/kinematics/swing-twist/ISwingTwistReachBound";
import { prepareSwingTwistReachBound } from "../internal/kinematics/swing-twist/prepareSwingTwistReachBound";

/**
 * The swing region of a ball joint: the farthest the limb may point from its
 * rest direction along each great circle, read once off the constraint's
 * flexion and abduction intervals and kept.
 *
 * The region is the star of the directions the intervals reach with no twist
 * (and the constraint's `swingDeg`), widened for a proximal twist by the reach
 * of every twist in its interval, and raised so it turns no faster than `SLOPE`
 * with the azimuth. `swingTwistRange` reads its radius and brings a rotation
 * back into it.
 */
export namespace AutoMovieEngineSwingTwistRegion {
  /**
   * Build the region of a constraint on a joint's frame.
   *
   * Each call scans every ray, so a joint is prepared once and carries its
   * region (`IAutoMoviePreparedJointRotationFrame.region`).
   *
   * @param constraint The constraint.
   * @param joint The joint's axes and rest frame.
   * @returns The region.
   */
  export function prepare(
    constraint: IAutoMovieJointConstraint,
    joint: IAutoMovieJointRotationFrame,
  ): IAutoMovieSwingTwistRegion {
    const table: Float64Array = build(constraint, joint);
    return { constraint, table, greatest: Math.max(...table) };
  }
}

/**
 * Fastest change of the region's radius with azimuth, in degrees per degree.
 *
 * Provisional: a projection's step is at most about three times the azimuth's.
 */
const SLOPE: number = 3;

/** Step of the scan for the farthest reached swing on a ray, in degrees. */
const SCAN: number = 0.5;

/** Bisections refining the scan: twenty halve half a degree below 1e-6. */
const HALVINGS: number = 20;

/**
 * Lead before a grid step, in degrees, that makes its cell inside from it on.
 *
 * The closed form's interval of reached swings must begin this far before the
 * step: far above the interval's own margins (a sine widened by 1e-9 moves an
 * end up to 0.003 degrees beside a quarter turn), far under the grid's half
 * degree.
 */
const COVERED: number = 0.01;

/** Build the region's radius on each ray: reached, widened and raised. */
function build(
  constraint: IAutoMovieJointConstraint,
  joint: IAutoMovieJointRotationFrame,
): Float64Array {
  // The limb points no farther from rest than its stated reach, which keeps
  // the rest direction's antipode outside (`ISwingTwist.reach`).
  const cap: number = constraint.swingTwist?.reach ?? 180;
  return raise(widen(reach(constraint, joint), constraint, joint)).map(
    (radius: number): number => Math.min(cap, radius),
  );
}

/**
 * Find the farthest swing on each ray that flexion and abduction reach.
 *
 * Scans from the far end in `SCAN` degree steps toward the rest direction,
 * then refines by `HALVINGS` bisections.
 */
function reach(
  clinical: IAutoMovieJointConstraint,
  joint: IAutoMovieJointRotationFrame,
): Float64Array {
  const rayBasis: IAutoMovieSwingTwistBasis.IBasis =
    joint.swing ?? AutoMovieEngineSwingTwistBasis.of(joint.axes);
  const flexionFirst: boolean =
    joint.axes.rotationOrder === "flexion-abduction-twist";

  // The reach equations use flexion as the inner factor. Exchange the two
  // swing axes and their clinical ranges for F·A, keeping the ray basis.
  const basis: IAutoMovieSwingTwistBasis.IBasis = flexionFirst
    ? { ...rayBasis, f: rayBasis.a, a: rayBasis.f }
    : rayBasis;
  const constraint: IAutoMovieJointConstraint = flexionFirst
    ? { ...clinical, flexion: clinical.abduction, abduction: clinical.flexion }
    : clinical;
  const frame: IAutoMovieRestFrame | undefined =
    flexionFirst && joint.frame !== undefined
      ? { flexion: joint.frame.abduction, abduction: joint.frame.flexion }
      : joint.frame;
  const table: Float64Array = new Float64Array(
    AutoMovieEngineSwingTwistBasis.RAYS,
  );
  const across: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.cross(basis.f, basis.u),
    basis.a,
  );

  // No swing past the intervals' closed-form reach on a ray can be inside
  // (`swingTwistReachBound`), and no grid step past the farthest one an
  // interval of reached swings holds, so the scan starts at that step: the
  // same steps from there on, the same bracket, the same table. An arm's
  // antipode is reached on every great circle, in an interval far narrower
  // than a step, and the scan passed it by a hundred steps on half of them.
  const bound:
    | ((cosine: number, sine: number) => ISwingTwistReachBound)
    | null = prepareSwingTwistReachBound(
      constraint,
      frame,
      basis,
      across,
      SCAN,
    );

  // Where the swing cone removes no direction the intervals reach, the
  // reached swings on a ray are the closed form's own intervals, so the one
  // that holds the scan's step places the scan's answer (`latticed`).
  const free: boolean = bound !== null && coneFree(constraint);

  // The flexion's turn about the basis's flexion axis, on that one axis for
  // every test of the build: the axis's direction and length prepared once,
  // each angle's quaternion the one Quaternion.fromAxisAngle gives.
  const flexed: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(basis.f);
  const circle: (
    azimuthDegrees: number,
  ) => (swing: number) => IAutoMovieVector3 =
    AutoMovieEngineSwingTwistBasis.prepareRay(rayBasis);
  const reached: (direction: IAutoMovieVector3) => boolean = prepareReached(
    constraint,
    frame,
    basis,
    across,
    flexed,
    free,
  );
  for (let ray: number = 0; ray < AutoMovieEngineSwingTwistBasis.RAYS; ++ray) {
    const azimuth: number = (360 * ray) / AutoMovieEngineSwingTwistBasis.RAYS;
    const direction: (swing: number) => IAutoMovieVector3 = circle(azimuth);
    function inside(swing: number): boolean {
      return reached(direction(swing));
    }
    const angle: number = azimuth / AutoMovieEngineSwingTwistBasis.DEG;
    const span: ISwingTwistReachBound | null =
      bound === null ? null : bound(Math.cos(angle), Math.sin(angle));
    const farthest: number = span === null ? 180 : span.most;
    if (free) {
      const placed: number | null =
        span === null ? null : latticed(inside, span.cell, span.low, span.high);
      if (placed !== null) {
        table[ray] = placed;
        continue;
      }
    }
    const start: number = Math.min(
      180 - SCAN,
      Math.ceil(farthest / SCAN) * SCAN,
      span === null ? Infinity : span.cell,
    );
    let hi: number = start + SCAN;
    let lo: number = 0;
    for (let swing: number = start; swing > 0; swing -= SCAN) {
      if (inside(swing)) {
        lo = swing;
        break;
      }
      hi = swing;
    }
    for (let i: number = 0; i < HALVINGS && lo > 0; ++i) {
      const mid: number = (lo + hi) / 2;
      if (inside(mid)) lo = mid;
      else hi = mid;
    }
    table[ray] = lo;
  }
  return table;
}

/**
 * Place the scan's own answer on a ray from the closed form; null if unplaced.
 *
 * The scan's answer is the farthest point of the `SCAN / 2 ** HALVINGS`
 * lattice above its last inside grid step that is inside with the next one
 * outside. The closed form (`ISwingTwistReachBound`) gives the grid step
 * `cell`, coverage from `COVERED` before it, and the interval end `ended`.
 * The point is sought downward from `ended` by doubling steps and a lattice
 * bisection, each read off the scan's own test, so the answer is the scan's.
 */
function latticed(
  inside: (swing: number) => boolean,
  cell: number,
  covered: number | null,
  ended: number | null,
): number | null {
  const cells: number = 2 ** HALVINGS;
  if (
    covered === null ||
    ended === null ||
    cell <= 0 ||
    covered + COVERED > cell ||
    ended < cell
  )
    return null;
  if (!inside(cell)) return null;

  // The lattice point known outside: the first past the interval's end, or
  // the cell's top, which the scan takes as outside without reading it.
  let high: number = Math.min(
    cells,
    Math.floor((ended - cell) / (SCAN / cells)) + 1,
  );
  let low: number = 0;
  for (let back: number = 1; high - back > low; back *= 2) {
    if (inside(cell + (high - back) * (SCAN / cells))) {
      low = high - back;
      break;
    }
    high -= back;
  }
  while (high - low > 1) {
    const middle: number = Math.floor((low + high) / 2);
    if (inside(cell + middle * (SCAN / cells))) low = middle;
    else high = middle;
  }
  return cell + low * (SCAN / cells);
}

/**
 * Whether the swing cone removes no direction flexion and abduction reach.
 *
 * True when the greatest combined swing over the box,
 * `2 acos(cos(f / 2) cos(a / 2))`, lies within the cone, or there is no cone.
 */
function coneFree(constraint: IAutoMovieJointConstraint): boolean {
  if (typeof constraint.swingDeg !== "number") return true;
  const flexion: IAutoMovieAngleRange | null = constraint.flexion;
  const abduction: IAutoMovieAngleRange | null = constraint.abduction;
  if (flexion === null || abduction === null) return false;
  function cosines(range: IAutoMovieAngleRange): [number, number] {
    let least: number = Math.min(
      Math.cos(range.min / 2 / AutoMovieEngineSwingTwistBasis.DEG),
      Math.cos(range.max / 2 / AutoMovieEngineSwingTwistBasis.DEG),
    );
    let most: number = Math.max(
      Math.cos(range.min / 2 / AutoMovieEngineSwingTwistBasis.DEG),
      Math.cos(range.max / 2 / AutoMovieEngineSwingTwistBasis.DEG),
    );

    // A half angle passing a whole number of half turns reaches 1 or -1: an
    // even turn gives 1 and an odd one -1. Only the first two turns the
    // range holds can change either, since they already hold both parities;
    // reading the rest would walk a range of any width one turn at a time.
    const turn: number = Math.ceil(range.min / 360);
    for (const held of [turn, turn + 1])
      if (held * 360 <= range.max) {
        if (held % 2 === 0) most = 1;
        else least = -1;
      }
    return [least, most];
  }
  const [fLow, fHigh]: [number, number] = cosines(flexion);
  const [aLow, aHigh]: [number, number] = cosines(abduction);
  const product: number = Math.min(
    fLow * aLow,
    fLow * aHigh,
    fHigh * aLow,
    fHigh * aHigh,
  );
  return (
    (Math.acos(AutoMovieEngineSwingTwistBasis.clamp(product, -1, 1)) * 360) /
      Math.PI <=
    constraint.swingDeg
  );
}

/**
 * Widen each ray's reach by the proximal twist interval.
 *
 * A proximal twist turns every reached direction about the rest direction by
 * its angle (on a hip flexed forward it swings the thigh sideways), shifting
 * each ray's reach along the azimuth.
 */
function widen(
  table: Float64Array,
  constraint: IAutoMovieJointConstraint,
  joint: IAutoMovieJointRotationFrame,
): Float64Array {
  const twist: IAutoMovieAngleRange | null = constraint.twist;
  if (
    joint.axes.rotationOrder === "flexion-abduction-twist" ||
    joint.axes.twistPlacement === "distal" ||
    twist === null
  )
    return table;
  const rig: (clinical: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToRigAngle(joint.frame?.twist);
  const ends: readonly number[] = [rig(twist.min)!, rig(twist.max)!];
  const low: number = Math.min(...ends);
  const high: number = Math.max(...ends);

  // A twist interval of a whole turn carries every reached direction all the
  // way around the rest axis, so every ray reaches the farthest of all; its
  // shifts would visit every ray anyway, one degree at a time over a width
  // that may be any finite size.
  if (high - low >= 360)
    return new Float64Array(AutoMovieEngineSwingTwistBasis.RAYS).fill(
      Math.max(...table),
    );
  const width: number = 360 / AutoMovieEngineSwingTwistBasis.RAYS;
  const turned: Float64Array = new Float64Array(
    AutoMovieEngineSwingTwistBasis.RAYS,
  );
  for (let ray: number = 0; ray < AutoMovieEngineSwingTwistBasis.RAYS; ++ray) {
    let most: number = table[ray]!;

    // Narrower than a turn, the interval holds at most RAYS + 1 shifts a
    // width apart; the count also ends a walk whose `shift += width` no
    // longer moves a shift of magnitude past 2^53 widths.
    for (
      let shift: number = low, count: number = 0;
      shift <= high + 1e-9 && count <= AutoMovieEngineSwingTwistBasis.RAYS;
      shift += width, ++count
    ) {
      const from: number = AutoMovieEngineMath.positiveModulo(
        Math.round(ray - shift / width),
        AutoMovieEngineSwingTwistBasis.RAYS,
      );
      most = Math.max(most, table[from]!);
    }
    turned[ray] = most;
  }
  return turned;
}

/**
 * Raise the radius to the least `SLOPE`-limited function at or above it.
 *
 * Where the region's edge runs along a ray, the reach jumps between rays and
 * so would a projection; raising gains a sliver beside such an edge and loses
 * nothing. A ray `apart` away lends `table[other] - SLOPE * apart * width`,
 * which stops being positive past the greatest radius, so only nearer rays are
 * read and each value equals what all rays would give.
 */
function raise(table: Float64Array): Float64Array {
  const raised: Float64Array = new Float64Array(
    AutoMovieEngineSwingTwistBasis.RAYS,
  );
  const width: number = 360 / AutoMovieEngineSwingTwistBasis.RAYS;
  let top: number = 0;
  for (let ray: number = 0; ray < AutoMovieEngineSwingTwistBasis.RAYS; ++ray) top = Math.max(top, table[ray]!);
  for (let ray: number = 0; ray < AutoMovieEngineSwingTwistBasis.RAYS; ++ray) {
    let most: number = 0;
    for (let apart: number = 0; 2 * apart <= AutoMovieEngineSwingTwistBasis.RAYS; ++apart) {
      const drop: number = SLOPE * apart * width;
      if (drop >= top) break;
      most = Math.max(
        most,
        table[(ray + apart) % AutoMovieEngineSwingTwistBasis.RAYS]! - drop,
        table[(ray + AutoMovieEngineSwingTwistBasis.RAYS - apart) % AutoMovieEngineSwingTwistBasis.RAYS]! - drop,
      );
    }
    raised[ray] = Math.min(180, most);
  }
  return raised;
}

/**
 * Prepare whether flexion and abduction reach a direction in either reading.
 *
 * Twist is zero and the swing cone applies. The caller maps its inner and
 * outer factors to flexion and abduction. Abduction keeps the part along its
 * own axis, so that part gives two flexions and an abduction for each.
 */
function prepareReached(
  constraint: IAutoMovieJointConstraint,
  frame: IAutoMovieRestFrame | undefined,
  basis: IAutoMovieSwingTwistBasis.IBasis,
  across: number,
  flexed: (degrees: number) => IAutoMovieQuaternion,
  free: boolean,
): (direction: IAutoMovieVector3) => boolean {
  const flexion: IAutoMovieAngleRange = constraint.flexion!;
  const abduction: IAutoMovieAngleRange = constraint.abduction!;
  const clinicalFlexion: (rig: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToClinicalAngle(frame?.flexion);
  const admits: (f: number, rigAbduction: number) => boolean = prepareAdmits(
    constraint,
    frame,
    free,
    abduction,
  );
  const rigAbduction: (clinical: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToRigAngle(frame?.abduction);
  const flexionAlias: (angle: number) => number =
    AutoMovieEngineMath.prepareNearestAngleAlias(flexion);
  return (direction: IAutoMovieVector3): boolean => {
    const first: number =
      Math.asin(
        AutoMovieEngineSwingTwistBasis.clamp(
          AutoMovieEngineVector3.dot(direction, basis.a) / across,
          -1,
          1,
        ),
      ) * AutoMovieEngineSwingTwistBasis.DEG;
    const projected: IAutoMovieVector3 = flat(direction, basis.a);
    for (const f of [first, 180 - first]) {
      // A branch outside the flexion interval is unreachable for every abduction.
      const clinical: number = flexionAlias(clinicalFlexion(f)!);
      if (clinical < flexion.min || clinical > flexion.max) continue;
      const swung: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        flexed(f),
        basis.u,
      );
      const from: IAutoMovieVector3 = flat(swung, basis.a);
      const to: IAutoMovieVector3 = projected;
      if (
        AutoMovieEngineVector3.length(from) < 1e-9 ||
        AutoMovieEngineVector3.length(to) < 1e-9
      ) {
        // On the abduction axis any abduction keeps the direction.
        for (const a of [
          abduction.min,
          abduction.max,
          (abduction.min + abduction.max) / 2,
        ])
          if (admits(clinical, rigAbduction(a)!)) return true;
        continue;
      }
      const a: number =
        Math.atan2(
          AutoMovieEngineVector3.dot(
            basis.a,
            AutoMovieEngineVector3.cross(from, to),
          ),
          AutoMovieEngineVector3.dot(from, to),
        ) * AutoMovieEngineSwingTwistBasis.DEG;
      if (admits(clinical, a)) return true;
    }
    return false;
  };
}

/**
 * Prepare the test of one clinical reading.
 *
 * Frame, interval and swing cone are tested in the same order.
 */
function prepareAdmits(
  constraint: IAutoMovieJointConstraint,
  frame: IAutoMovieRestFrame | undefined,
  free: boolean,
  abduction: IAutoMovieAngleRange,
): (f: number, rigAbduction: number) => boolean {
  const clinical: (rig: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToClinicalAngle(frame?.abduction);
  const alias: (angle: number) => number =
    AutoMovieEngineMath.prepareNearestAngleAlias(abduction);
  return (f: number, rigAbduction: number): boolean => {
    const a: number = alias(clinical(rigAbduction)!);
    return (
      a >= abduction.min &&
      a <= abduction.max &&
      (free ||
        typeof constraint.swingDeg !== "number" ||
        AutoMovieEngineKinematics.swingConeAngle(f, a) <= constraint.swingDeg)
    );
  };
}

/** Remove a vector's part along a unit axis. */
function flat(
  v: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    v,
    AutoMovieEngineVector3.scale(axis, AutoMovieEngineVector3.dot(v, axis)),
  );
}
