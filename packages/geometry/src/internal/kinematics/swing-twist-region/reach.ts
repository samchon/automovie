import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieSwingTwistBasis,
  IAutoMovieVector3,
} from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations/powBinary64";
import { bracketedBisection } from "../../numeric-search/bracketedSearch/bracketedBisection";
import { prepareAxisAngle } from "../../rotation/quaternion";
import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { cross, dot } from "../../vectors/vector3";
import type { ISwingTwistReachBound } from "../swing-twist/ISwingTwistReachBound";
import { SWING_TWIST_RAYS } from "../swing-twist/SWING_TWIST_RAYS";
import { prepareSwingTwistRay } from "../swing-twist/prepareSwingTwistRay";
import { prepareSwingTwistReachBound } from "../swing-twist/prepareSwingTwistReachBound";
import { swingTwistBasisOf } from "../swing-twist/swingTwistBasisOf";
import { HALVINGS } from "./HALVINGS";
import { SCAN } from "./SCAN";
import { coneFree } from "./coneFree";
import { latticed } from "./latticed";
import { prepareReached } from "./prepareReached";

/**
 * Find the farthest swing on each ray that flexion and abduction reach.
 *
 * Scans from the far end in `SCAN` degree steps toward the rest direction,
 * then refines by `HALVINGS` bisections.
 */
export function reach(
  clinical: IAutoMovieJointConstraint,
  joint: IAutoMovieJointRotationFrame,
): Float64Array {
  const rayBasis: IAutoMovieSwingTwistBasis.IBasis =
    joint.swing ?? swingTwistBasisOf(joint.axes);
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
  const table: Float64Array = new Float64Array(SWING_TWIST_RAYS);
  const across: number = dot(cross(basis.f, basis.u), basis.a);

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
    prepareAxisAngle(basis.f);
  const circle: (
    azimuthDegrees: number,
  ) => (swing: number) => IAutoMovieVector3 =
    prepareSwingTwistRay(rayBasis);
  const reached: (direction: IAutoMovieVector3) => boolean = prepareReached(
    constraint,
    frame,
    basis,
    across,
    flexed,
    free,
  );
  const bisectionScale: number = powBinary64(2, 0.5 - HALVINGS);
  for (let ray: number = 0; ray < SWING_TWIST_RAYS; ++ray) {
    const azimuth: number = (360 * ray) / SWING_TWIST_RAYS;
    const direction: (swing: number) => IAutoMovieVector3 = circle(azimuth);
    function inside(swing: number): boolean {
      return reached(direction(swing));
    }
    const angle: number = azimuth / RAD2DEG;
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
    table[ray] =
      lo > 0
        ? bracketedBisection(
            inside,
            lo,
            hi,
            (hi - lo) * bisectionScale,
            "lower",
          )
        : 0;
  }
  return table;
}
