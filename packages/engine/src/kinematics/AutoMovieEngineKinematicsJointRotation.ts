import type {
  AutoMovieClinicalAxis,
  IAutoMovieAxisFrame,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineClinicalAngle } from "../rom/internal/AutoMovieEngineClinicalAngle";
import { AutoMovieEngineRigAngle } from "../rom/internal/AutoMovieEngineRigAngle";
import { AutoMovieEngineKinematics } from "./AutoMovieEngineKinematics";

/** Clinical joint rotation conversion on an admitted basis. */
export namespace AutoMovieEngineKinematicsJointRotation {
  /** Destination for the selected joint-ROM overshoot. */
  export interface IScore {
    /** Selected ROM overshoot in degrees, when present. */
    overshoot: number | undefined;
  }

  /** Compose a clinical joint record on one prepared basis. */
  export type IComposer = (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ) => IAutoMovieQuaternion;

  /**
   * Read clinical joint angles from a quaternion on its admitted basis.
   */
  export function decomposeJointRotationOnBasis(
    q: IAutoMovieQuaternion,
    basis: IAutoMovieJointAxes,
    frame?: IAutoMovieRestFrame,
    domain?: IAutoMovieJointRotationDomain,
  ): IAutoMovieResolvedJointAngles {
    return extractAngles(q, basis, frame, domain);
  }

  /**
   * Prepare the reading of any quaternion on one admitted basis, frame and
   * domain.
   */
  export function prepareDecomposeJointRotation(
    basis: IAutoMovieJointAxes,
    frame?: IAutoMovieRestFrame,
    domain?: IAutoMovieJointRotationDomain,
  ): (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles {
    return (q: IAutoMovieQuaternion): IAutoMovieResolvedJointAngles =>
      extractAngles(q, basis, frame, domain);
  }

  /**
   * The same decomposition with the ROM overshoot its chart choice scored for
   * the reading it returns, written into `into`: the gate's own sum
   * (`jointRomOvershoot`) of the returned angles under the domain's constraint,
   * which a caller ranking the reading by that sum need not scan again.
   * Undefined where the choice scored no such sum: no domain or a null
   * constraint, or a constraint gated by swing and twist, whose readings are
   * ranked by its box alone.
   * @param q Bone-local articulation rotation; unit length expected.
   * @param basis Orthonormal clinical axis basis, as `normalizeJointAxes`
   * returns it.
   * @param frame Rest frame lifting rest-relative angles to clinical ones.
   * @param domain Bone and resolved ROM that choose among equivalent charts.
   * @param into Receives the overshoot, degrees, or undefined.
   * @returns The angles `decomposeJointRotationOnBasis` returns.
   */
  export function scoreDecomposedJointRotation(
    q: IAutoMovieQuaternion,
    basis: IAutoMovieJointAxes,
    frame: IAutoMovieRestFrame | undefined,
    domain: IAutoMovieJointRotationDomain | undefined,
    into: IScore,
  ): IAutoMovieResolvedJointAngles {
    into.overshoot = undefined;
    return extractAngles(q, basis, frame, domain, into);
  }

  /**
   * Compose clinical joint angles into a basis rotation quaternion.
   */
  export function jointToQuaternionOnBasis(
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
    basis: IAutoMovieJointAxes,
    frame?: IAutoMovieRestFrame,
  ): IAutoMovieQuaternion {
    const qFlexion: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.fromAxisAngle(
        basis.flexion,
        readRigAngle(joint, "flexion", frame?.flexion),
      );
    const qAbduction: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.fromAxisAngle(
        basis.abduction,
        readRigAngle(joint, "abduction", frame?.abduction),
      );
    const qTwist: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.fromAxisAngle(
        basis.twist,
        readRigAngle(joint, "twist", frame?.twist),
      );
    return composeJoint(basis, qFlexion, qAbduction, qTwist);
  }

  /**
   * Prepare a composer for changing clinical coordinates on the same admitted
   * basis and frame: the three axes' directions and lengths are read once, and
   * each call converts the coordinates and composes them as `run` does. Every
   * result is a fresh quaternion.
   */
  export function prepareJointToQuaternionOnBasis(
    basis: IAutoMovieJointAxes,
    frame?: IAutoMovieRestFrame,
  ): IComposer {
    const flexion: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(basis.flexion);
    const abduction: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(basis.abduction);
    const twist: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(basis.twist);
    return (
      joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
    ): IAutoMovieQuaternion =>
      composeJoint(
        basis,
        flexion(readRigAngle(joint, "flexion", frame?.flexion)),
        abduction(readRigAngle(joint, "abduction", frame?.abduction)),
        twist(readRigAngle(joint, "twist", frame?.twist)),
      );
  }
}

/*
 * Degrees per radian for the closed-form angle extraction.
 */
const RAD2DEG: number = 180 / Math.PI;

/*
 * Projected cosine at or below which the gimbal convention pins one outer
 * angle: the square root of the binary64 unit roundoff, about 1.5e-8.
 *
 * With a projected cosine `c`, the two outer angles are read from matrix
 * entries of size `c` that carry a rounding error of about one unit roundoff
 * `e`, so each is uncertain by about `e / c` radians; pinning one of them to
 * zero instead rebuilds the rotation within `c` times the pinned angle. The two
 * errors meet at `c = sqrt(e)`, the usual balance of a rounding against a
 * truncation error, where both are near 1e-8 radian. A narrower band leaves
 * turns whose outer angles are rounding noise, tens of degrees at `c` near
 * 1e-15, which a caller that holds one of the two (a hinge's immobile abduction
 * clamped to zero) then shows as a rotation error of that size: an elbow held
 * at a right angle read a different forearm twist every call. Resolvable
 * near-gimbal turns, from about a millionth of a degree off the right angle,
 * stay active.
 */
const GIMBAL_COSINE_EPSILON: number = Math.sqrt(Number.EPSILON);

/*
 * The axis rotated by `q`, `readRotatedVector`'s expressions, into three cells
 * from `offset`.
 */
function rotateInto(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
  columns: Float64Array,
  offset: number,
): void {
  const tx: number = 2 * (q.y * v.z - q.z * v.y);
  const ty: number = 2 * (q.z * v.x - q.x * v.z);
  const tz: number = 2 * (q.x * v.y - q.y * v.x);
  columns[offset] = v.x + q.w * tx + (q.y * tz - q.z * ty);
  columns[offset + 1] = v.y + q.w * ty + (q.z * tx - q.x * tz);
  columns[offset + 2] = v.z + q.w * tz + (q.x * ty - q.y * tx);
}

/*
 * Original dot read/multiply/add order against one completed private column.
 */
function columnDot(
  axis: IAutoMovieVector3,
  columns: Float64Array,
  offset: number,
): number {
  return (
    axis.x * columns[offset]! +
    axis.y * columns[offset + 1]! +
    axis.z * columns[offset + 2]!
  );
}

/*
 * All actual quaternion admission, extraction, clinical lift and chart
 * selection.
 */
function extractAngles(
  q: IAutoMovieQuaternion,
  basis: IAutoMovieJointAxes,
  frame?: IAutoMovieRestFrame,
  domain?: IAutoMovieJointRotationDomain,
  into?: AutoMovieEngineKinematicsJointRotation.IScore,
): IAutoMovieResolvedJointAngles {
  // Right-handedness of the basis: +1 when flex × abd = +twist. A left-handed
  // triple is made right-handed by extracting against −twist, then negating the
  // recovered twist (a rotation about −t by θ is one about t by −θ).
  const { handed, twistAxis }: IHandedness = handednessOf(basis);

  // The three rotated axes in nine cells.
  const columns: Float64Array = new Float64Array(9);
  rotateInto(q, basis.flexion, columns, 0);
  rotateInto(q, basis.abduction, columns, 3);
  rotateInto(q, twistAxis, columns, 6);

  // Entries of R' = Mᵀ R M (M = [flex|abd|twist]): R'[i][j] = axisᵢ · (R axisⱼ).
  if (basis.rotationOrder === "flexion-abduction-twist") {
    // R = Rx(f)·Ry(a)·Rz(h*t) in the same right-handed basis.
    const m02: number = columnDot(basis.flexion, columns, 6);
    const m12: number = columnDot(basis.abduction, columns, 6);
    const m22: number = columnDot(twistAxis, columns, 6);
    const cosine: number = Math.hypot(m12, m22);
    return liftAngles(
      cosine <= GIMBAL_COSINE_EPSILON
        ? {
            // With the last angle pinned, the rotated abduction axis gives flexion.
            flexion:
              Math.atan2(
                columnDot(twistAxis, columns, 3),
                columnDot(basis.abduction, columns, 3),
              ) * RAD2DEG,
            abduction: m02 > 0 ? 90 : -90,
            twist: 0,
          }
        : {
            flexion: Math.atan2(-m12, m22) * RAD2DEG,
            abduction: Math.atan2(m02, cosine) * RAD2DEG,
            twist:
              handed *
              Math.atan2(
                -columnDot(basis.flexion, columns, 3),
                columnDot(basis.flexion, columns, 0),
              ) *
              RAD2DEG,
          },
      basis,
      handed,
      frame,
      domain,
      into,
    );
  }
  if (basis.twistPlacement === "distal") {
    // R = Ry(a)·Rx(f)·Rz(t): R12 = −sin f, R02 = sin a cos f, R22 = cos a cos f,
    // R10 = cos f sin t, R11 = cos f cos t (row i: basis axis i, column j:
    // basis axis j rotated)
    const r12: number = columnDot(basis.abduction, columns, 6);
    const r10: number = columnDot(basis.abduction, columns, 0);
    const r11: number = columnDot(basis.abduction, columns, 3);
    const cosine: number = Math.hypot(r10, r11);
    if (cosine <= GIMBAL_COSINE_EPSILON) {
      // with abduction pinned to 0, R = Rx(±90°)·Rz(t): R00 = cos t, R01 = −sin t
      const r00: number = columnDot(basis.flexion, columns, 0);
      const r01: number = columnDot(basis.flexion, columns, 3);
      return liftAngles(
        {
          flexion: r12 < 0 ? 90 : -90,
          abduction: 0,
          twist: handed * Math.atan2(-r01, r00) * RAD2DEG,
        },
        basis,
        handed,
        frame,
        domain,
        into,
      );
    }
    return liftAngles(
      {
        flexion: Math.atan2(-r12, cosine) * RAD2DEG,
        abduction:
          Math.atan2(
            columnDot(basis.flexion, columns, 6),
            columnDot(twistAxis, columns, 6),
          ) * RAD2DEG,
        twist: handed * Math.atan2(r10, r11) * RAD2DEG,
      },
      basis,
      handed,
      frame,
      domain,
      into,
    );
  }

  const m00: number = columnDot(basis.flexion, columns, 0);
  const m10: number = columnDot(basis.abduction, columns, 0);
  const m20: number = columnDot(twistAxis, columns, 0);
  const m21: number = columnDot(twistAxis, columns, 3);
  const m22: number = columnDot(twistAxis, columns, 6);

  const cosine: number = Math.hypot(m00, m10);
  if (cosine <= GIMBAL_COSINE_EPSILON) {
    // Gimbal: abduction = ±90°, flexion folds into twist. Pin flexion = 0.
    const m01: number = columnDot(basis.flexion, columns, 3);
    const m11: number = columnDot(basis.abduction, columns, 3);
    // Both gimbals leave only (twist ± flexion) determined; with flexion pinned
    // to 0, twist = −atan2(R'[0][1], R'[1][1]) reconstructs the rotation.
    const abduction: number = m20 < 0 ? 90 : -90;
    const twist: number = -Math.atan2(m01, m11) * RAD2DEG;
    return liftAngles(
      { flexion: 0, abduction, twist: handed * twist },
      basis,
      handed,
      frame,
      domain,
      into,
    );
  }

  return liftAngles(
    {
      flexion: Math.atan2(m21, m22) * RAD2DEG,
      abduction: Math.atan2(-m20, cosine) * RAD2DEG,
      twist: handed * Math.atan2(m10, m00) * RAD2DEG,
    },
    basis,
    handed,
    frame,
    domain,
    into,
  );
}

/*
 * Lift the three numerical rig angles through the unchanged clinical frame.
 */
function clinicalAngles(
  rig: IAutoMovieResolvedJointAngles,
  frame: IAutoMovieRestFrame | undefined,
): IAutoMovieResolvedJointAngles {
  // toClinicalAngle only returns null for a null input; these are numbers.
  return {
    flexion: AutoMovieEngineClinicalAngle.toClinicalAngle(
      rig.flexion,
      frame?.flexion,
    )!,
    abduction: AutoMovieEngineClinicalAngle.toClinicalAngle(
      rig.abduction,
      frame?.abduction,
    )!,
    twist: AutoMovieEngineClinicalAngle.toClinicalAngle(
      rig.twist,
      frame?.twist,
    )!,
  };
}

/*
 * Read each candidate's full-turn alias against its corresponding box interval.
 */
function alignAngles(
  candidate: IAutoMovieResolvedJointAngles,
  constraint: IAutoMovieJointConstraint,
): IAutoMovieResolvedJointAngles {
  return {
    flexion: AutoMovieEngineMath.nearestAngleAlias(
      candidate.flexion,
      constraint.flexion,
    ),
    abduction: AutoMovieEngineMath.nearestAngleAlias(
      candidate.abduction,
      constraint.abduction,
    ),
    twist: AutoMovieEngineMath.nearestAngleAlias(
      candidate.twist,
      constraint.twist,
    ),
  };
}

/*
 * Preserve principal/alternate chart construction, score order and
 * principal-on-tie selection.
 */
function liftAngles(
  rig: IAutoMovieResolvedJointAngles,
  basis: IAutoMovieJointAxes,
  handed: 1 | -1,
  frame: IAutoMovieRestFrame | undefined,
  domain: IAutoMovieJointRotationDomain | undefined,
  into: AutoMovieEngineKinematicsJointRotation.IScore | undefined,
): IAutoMovieResolvedJointAngles {
  const principal: IAutoMovieResolvedJointAngles = clinicalAngles(rig, frame);
  if (domain === undefined || domain.constraint === null) return principal;

  // Both Euler readings of one rotation share its swing-twist status; the
  // unchanged three-angle box ranks only the readings the pose can report.
  const constraint: IAutoMovieJointConstraint = boxOvershoot(domain.constraint);
  let selected: IAutoMovieResolvedJointAngles = principal;
  let overshoot: number = AutoMovieEngineKinematics.jointRomOvershoot(
    { bone: domain.bone, ...selected },
    constraint,
  );

  // A principal reading inside the box is the answer, and the alternate
  // chart, three sums of these finite angles through the frame the principal
  // has just admitted, can neither fail nor improve on it: it is read only
  // where the principal overshoots.
  if (overshoot === 0) {
    if (into !== undefined && constraint === domain.constraint)
      into.overshoot = 0;
    return selected;
  }
  const alternate: IAutoMovieResolvedJointAngles = clinicalAngles(
    AutoMovieEngineKinematics.alternateRigJointAngles(
      rig,
      basis.rotationOrder === "flexion-abduction-twist"
        ? undefined
        : basis.twistPlacement,
      handed,
    ),
    frame,
  );
  for (let index: number = 0; index < 2; index++) {
    // Nonnegative ROM fault distances cannot improve an exact zero score.
    // Both clinical charts already passed their original frame admission.
    // Numeric aliases cannot improve zero and therefore need no allocation.
    if (overshoot === 0) break;
    const candidate: IAutoMovieResolvedJointAngles = alignAngles(
      index === 0 ? principal : alternate,
      constraint,
    );

    // An unchanged alias scores the same and cannot be strictly better.
    if (
      Object.is(candidate.flexion, selected.flexion) &&
      Object.is(candidate.abduction, selected.abduction) &&
      Object.is(candidate.twist, selected.twist)
    )
      continue;
    const next: number = AutoMovieEngineKinematics.jointRomOvershoot(
      { bone: domain.bone, ...candidate },
      constraint,
    );
    if (next < overshoot) {
      selected = candidate;
      overshoot = next;
    }
  }
  if (into !== undefined && constraint === domain.constraint)
    into.overshoot = overshoot;
  return selected;
}

/*
 * A basis's handedness and signed twist axis, one cross product and one dot
 * product read directly from the basis.
 */
function handednessOf(basis: IAutoMovieJointAxes): IHandedness {
  // Right-handedness of the basis: +1 when flex × abd = +twist. A left-handed
  // triple is made right-handed by extracting against −twist, then negating the
  // recovered twist (a rotation about −t by θ is one about t by −θ).
  // The triple product t · (f × a), read in the cross product's and the dot's
  // own order, so the sign is the one those owners give.
  const f: IAutoMovieVector3 = basis.flexion;
  const a: IAutoMovieVector3 = basis.abduction;
  const t: IAutoMovieVector3 = basis.twist;
  const triple: number =
    t.x * (f.y * a.z - f.z * a.y) +
    t.y * (f.z * a.x - f.x * a.z) +
    t.z * (f.x * a.y - f.y * a.x);
  // A right-handed basis, the common case, extracts against its own twist
  // axis (scaling by 1 changes no component), so only a left-handed one
  // forms a vector.
  return triple >= 0
    ? { handed: 1, twistAxis: t }
    : { handed: -1, twistAxis: AutoMovieEngineVector3.scale(t, -1) };
}

/*
 * A constraint as the readings are ranked by: itself, or for one gated by swing
 * and twist a copy with that gate set aside.
 */
function boxOvershoot(
  constraint: IAutoMovieJointConstraint,
): IAutoMovieJointConstraint {
  return constraint.swingTwist === undefined || constraint.swingTwist === null
    ? constraint
    : { ...constraint, swingTwist: null };
}

/*
 * A basis's handedness and the twist axis an extraction reads against.
 */
interface IHandedness {
  /*
   * +1 when flexion × abduction = +twist, else -1.
   */
  handed: 1 | -1;

  /*
   * The twist axis times the handedness.
   */
  twistAxis: IAutoMovieVector3;
}

/*
 * Preserve null rest, angle admission and the caller's clinical frame map.
 */
function readRigAngle(
  joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  axis: AutoMovieClinicalAxis,
  frame: IAutoMovieAxisFrame | undefined,
): number {
  const value: number | null = joint[axis];

  return AutoMovieEngineRigAngle.toRigAngle(value, frame) ?? 0;
}

/*
 * Multiply the three axis factors in the basis's declared order.
 */
function composeJoint(
  basis: IAutoMovieJointAxes,
  flexion: IAutoMovieQuaternion,
  abduction: IAutoMovieQuaternion,
  twist: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  if (basis.rotationOrder === "flexion-abduction-twist")
    return AutoMovieEngineQuaternion.multiply(
      flexion,
      AutoMovieEngineQuaternion.multiply(abduction, twist),
    );
  return basis.twistPlacement === "distal"
    ? AutoMovieEngineQuaternion.multiply(
        abduction,
        AutoMovieEngineQuaternion.multiply(flexion, twist),
      )
    : AutoMovieEngineQuaternion.multiply(
        twist,
        AutoMovieEngineQuaternion.multiply(abduction, flexion),
      );
}
