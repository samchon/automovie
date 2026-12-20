import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../internal/kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import { humanSegmentFrameAbout } from "../../internal/kinematics/segment-frame/humanSegmentFrameAbout";
import { humanSegmentFrameCardanZXY } from "../../internal/kinematics/segment-frame/humanSegmentFrameCardanZXY";
import { humanSegmentFrameChain } from "../../internal/kinematics/segment-frame/humanSegmentFrameChain";
import { humanSegmentFrameColumns } from "../../internal/kinematics/segment-frame/humanSegmentFrameColumns";
import { humanSegmentFrameCompose } from "../../internal/kinematics/segment-frame/humanSegmentFrameCompose";
import { humanSegmentFrameEulerYXY } from "../../internal/kinematics/segment-frame/humanSegmentFrameEulerYXY";
import { humanSegmentFrameFemur } from "../../internal/kinematics/segment-frame/humanSegmentFrameFemur";
import { humanSegmentFrameForearm } from "../../internal/kinematics/segment-frame/humanSegmentFrameForearm";
import { humanSegmentFrameFromXY } from "../../internal/kinematics/segment-frame/humanSegmentFrameFromXY";
import { humanSegmentFrameFromYX } from "../../internal/kinematics/segment-frame/humanSegmentFrameFromYX";
import { humanSegmentFrameFromYZ } from "../../internal/kinematics/segment-frame/humanSegmentFrameFromYZ";
import { humanSegmentFrameHumerus } from "../../internal/kinematics/segment-frame/humanSegmentFrameHumerus";
import { humanSegmentFrameInverse } from "../../internal/kinematics/segment-frame/humanSegmentFrameInverse";
import { humanSegmentFrameMatrix } from "../../internal/kinematics/segment-frame/humanSegmentFrameMatrix";
import { humanSegmentFrameMid } from "../../internal/kinematics/segment-frame/humanSegmentFrameMid";
import { humanSegmentFrameMirror } from "../../internal/kinematics/segment-frame/humanSegmentFrameMirror";
import { humanSegmentFrameMultiply } from "../../internal/kinematics/segment-frame/humanSegmentFrameMultiply";
import { humanSegmentFrameMultiplyVector } from "../../internal/kinematics/segment-frame/humanSegmentFrameMultiplyVector";
import { humanSegmentFrameParallel } from "../../internal/kinematics/segment-frame/humanSegmentFrameParallel";
import { humanSegmentFramePerpendicular } from "../../internal/kinematics/segment-frame/humanSegmentFramePerpendicular";
import { humanSegmentFrameRelative } from "../../internal/kinematics/segment-frame/humanSegmentFrameRelative";
import { humanSegmentFrameToLocal } from "../../internal/kinematics/segment-frame/humanSegmentFrameToLocal";
import { humanSegmentFrameToLocalDirection } from "../../internal/kinematics/segment-frame/humanSegmentFrameToLocalDirection";
import { humanSegmentFrameToWorld } from "../../internal/kinematics/segment-frame/humanSegmentFrameToWorld";
import { humanSegmentFrameToWorldDirection } from "../../internal/kinematics/segment-frame/humanSegmentFrameToWorldDirection";
import { humanSegmentFrameTranspose } from "../../internal/kinematics/segment-frame/humanSegmentFrameTranspose";
import { humanSegmentFrameUnit } from "../../internal/kinematics/segment-frame/humanSegmentFrameUnit";
import { humanSegmentFrameWorld } from "../../internal/kinematics/segment-frame/humanSegmentFrameWorld";
import { humanCanonicalDirection } from "../../internal/parameter-resolution/humanCanonicalDirection";
import { humanCanonicalPoint } from "../../internal/parameter-resolution/humanCanonicalPoint";

/**
 * The segment-frame law: a body segment's frame built from its landmarks by a written definition, and the chain that hangs the segments
 * on their parents by one rotation per joint.
 *
 * A frame is an origin and three unit axes X, Y, Z, all in the figure's frame (millimetres), right-handed: Z = X x Y. The ISB
 * recommendations write every segment so (Wu et al. 2002, J Biomech 35:543-548; Wu et al. 2005, J Biomech 38:981-992): X anterior, Y
 * along the segment toward its proximal end (cranial for the trunk), Z to the right. The figure keeps one side, the stored side (+Z), and
 * its twin is the reflection in z = 0 ({@link mirror}); ISB's right-side definitions read on the stored side.
 *
 * A joint's zero is the child's axes parallel to its parent's, the zero of ISB's joint coordinate systems (the anatomical position).
 * With the axes as the columns of a matrix A, a joint's rotation is `R = A_parent^T A_child`, the child's axes written in its parent's
 * frame, and a pose is one rotation per joint: {@link world} composes `A_child = A_parent R` down the tree, so the reference rotations
 * return the reference frames and identity rotations the neutral body. A segment's origin is the joint centre it pivots about; its place
 * in its parent's frame, `A_parent^T (o_child - o_parent)`, is a constant of the body.
 */
export namespace AutoMovieHumanSegmentFrame {
  /**
   * Convert a clinical figure point in mm to canonical metres.
   *
   * The shared origin stays fixed. Forward, up and anatomical right in clinical
   * coordinates map to canonical +Z, +Y and −X. Apply the segment's world
   * transform before calling this on a local measurement.
   */
  export function canonicalPoint(
    point: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanCanonicalPoint(point);
  }

  /** Rotate a clinical figure direction or axis into the canonical frame without scaling. */
  export function canonicalDirection(
    vector: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanCanonicalDirection(vector);
  }

  /** A frame from an exact Y and a hint for Z: Z is the hint made square to Y, X = Y x Z. */
  export function fromYZ(
    origin: AutoMovieVector3Tuple,
    y: AutoMovieVector3Tuple,
    z: AutoMovieVector3Tuple,
  ): IAutoMovieHumanSegmentFrame {
    return humanSegmentFrameFromYZ(origin, y, z);
  }

  /** A frame from an exact Y and a hint for X: X is the hint made square to Y, Z = X x Y. */
  export function fromYX(
    origin: AutoMovieVector3Tuple,
    y: AutoMovieVector3Tuple,
    x: AutoMovieVector3Tuple,
  ): IAutoMovieHumanSegmentFrame {
    return humanSegmentFrameFromYX(origin, y, x);
  }

  /** A frame from an exact X and a hint for Y: Y is the hint made square to X, Z = X x Y. */
  export function fromXY(
    origin: AutoMovieVector3Tuple,
    x: AutoMovieVector3Tuple,
    y: AutoMovieVector3Tuple,
  ): IAutoMovieHumanSegmentFrame {
    return humanSegmentFrameFromXY(origin, x, y);
  }

  /** A frame at `origin` with the axes of `parent`: a segment rigid to and parallel with its parent. */
  export function parallel(
    origin: AutoMovieVector3Tuple,
    parent: IAutoMovieHumanSegmentFrame,
  ): IAutoMovieHumanSegmentFrame {
    return humanSegmentFrameParallel(origin, parent);
  }

  /**
   * The humerus, Wu et al. 2005 2.3.4 option 1, on the stored side: Y from the epicondyles' midpoint to the glenohumeral centre, X the
   * normal of the plane through GH, EL and EM, forward, Z = X x Y. With EL lateral (+Z) and EM medial, `(EL - GH) x (EM - GH)` points
   * forward, so no hint is needed. ISB's origin is GH, which is also the joint the segment pivots about.
   */
  export function humerus(
    gh: AutoMovieVector3Tuple,
    el: AutoMovieVector3Tuple,
    em: AutoMovieVector3Tuple,
  ): IAutoMovieHumanSegmentFrame {
    return humanSegmentFrameHumerus(gh, el, em);
  }

  /**
   * The forearm, Wu et al. 2005 2.3.6, on the stored side: Y from the ulnar styloid US to the epicondyles' midpoint, X the normal of the
   * plane through US, RS and that midpoint, forward, Z = X x Y. With RS lateral of US in the anatomical position, `(E - US) x (RS - US)`
   * points forward. The origin is the elbow centre the segment pivots about; ISB's origin US is a constant translation inside the segment
   * that changes no axis and no joint angle.
   */
  export function forearm(
    elbow: AutoMovieVector3Tuple,
    us: AutoMovieVector3Tuple,
    rs: AutoMovieVector3Tuple,
    el: AutoMovieVector3Tuple,
    em: AutoMovieVector3Tuple,
  ): IAutoMovieHumanSegmentFrame {
    return humanSegmentFrameForearm(elbow, us, rs, el, em);
  }

  /**
   * The femur, Wu et al. 2002 4.4, on the stored side: Y from the femoral epicondyles' midpoint to the hip centre, Z the lateral
   * epicondyle's direction from the medial one made square to Y (in the plane of the hip centre and both epicondyles, to the right on the
   * stored side), X = Y x Z. ISB's origin is the hip centre, the joint the segment pivots about.
   */
  export function femur(
    hip: AutoMovieVector3Tuple,
    lateral: AutoMovieVector3Tuple,
    medial: AutoMovieVector3Tuple,
  ): IAutoMovieHumanSegmentFrame {
    return humanSegmentFrameFemur(hip, lateral, medial);
  }

  /** The axes as the columns of a matrix. */
  export function matrix(
    frame: IAutoMovieHumanSegmentFrame,
  ): AutoMovieMatrix3Tuple {
    return humanSegmentFrameMatrix(frame);
  }

  /** The frame whose axes are the columns of `m`. */
  export function columns(
    origin: AutoMovieVector3Tuple,
    m: AutoMovieMatrix3Tuple,
  ): IAutoMovieHumanSegmentFrame {
    return humanSegmentFrameColumns(origin, m);
  }

  /** A point of the figure's frame in the segment's frame: `A^T (p - o)`. */
  export function toLocal(
    frame: IAutoMovieHumanSegmentFrame,
    p: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanSegmentFrameToLocal(frame, p);
  }

  /** A direction of the figure's frame in the segment's frame: `A^T d`. */
  export function toLocalDirection(
    frame: IAutoMovieHumanSegmentFrame,
    d: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanSegmentFrameToLocalDirection(frame, d);
  }

  /** A point of the segment's frame in the figure's frame: `o + A q`. */
  export function toWorld(
    frame: IAutoMovieHumanSegmentFrame,
    q: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanSegmentFrameToWorld(frame, q);
  }

  /** A direction of the segment's frame in the figure's frame: `A q`. */
  export function toWorldDirection(
    frame: IAutoMovieHumanSegmentFrame,
    q: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanSegmentFrameToWorldDirection(frame, q);
  }

  /** `child`, written in `parent`'s frame, placed in the figure's frame: the rigid transform `parent o child`. */
  export function compose(
    parent: IAutoMovieHumanSegmentFrame,
    child: IAutoMovieHumanSegmentFrame,
  ): IAutoMovieHumanSegmentFrame {
    return humanSegmentFrameCompose(parent, child);
  }

  /** The inverse rigid transform: the figure's frame written in the segment's frame, so `compose(frame, inverse(frame))` is the identity. */
  export function inverse(
    frame: IAutoMovieHumanSegmentFrame,
  ): IAutoMovieHumanSegmentFrame {
    return humanSegmentFrameInverse(frame);
  }

  /** `child` written in `parent`'s frame: its origin `A_p^T (o_c - o_p)` and its rotation `A_p^T A_c`. */
  export function relative(
    parent: IAutoMovieHumanSegmentFrame,
    child: IAutoMovieHumanSegmentFrame,
  ): IAutoMovieHumanSegmentFrame.IRelativeResult {
    return humanSegmentFrameRelative(parent, child);
  }

  /**
   * The twin's frame: the reflection `S = diag(1, 1, -1)` in z = 0 of the origin, X and Y, with Z = X' x Y' = -S Z so the twin stays
   * right-handed. Its joint rotations are `D R D` with `D = diag(1, 1, -1)`, since `S A D` replaces `A` on both sides.
   */
  export function mirror(
    frame: IAutoMovieHumanSegmentFrame,
  ): IAutoMovieHumanSegmentFrame {
    return humanSegmentFrameMirror(frame);
  }

  /**
   * Convert parent-first frames in common figure coordinates into parent-local
   * joint offsets and reference rotations. A root retains figure coordinates.
   */
  export function chain(
    segments: IAutoMovieHumanSegmentFrame.ChainSegments,
  ): IAutoMovieHumanSegmentJoint[] {
    return humanSegmentFrameChain(segments);
  }

  /**
   * The frames of a posed chain: `A_child = A_parent R` and `o_child = o_parent + A_parent offset`, parent first. `pose` gives a joint's
   * replacement rotation by name; undefined keeps its reference rotation, so
   * `world(joints, () => undefined)` reconstructs the reference frames. A supplied
   * rotation replaces that reference rather than multiplying it as a delta.
   */
  export function world(
    joints: readonly IAutoMovieHumanSegmentJoint[],
    pose: IAutoMovieHumanSegmentFrame.WorldPose,
  ): Map<string, IAutoMovieHumanSegmentFrame> {
    return humanSegmentFrameWorld(joints, pose);
  }

  /** The rotation by `angle` radians about the unit axis `axis` (0 X, 1 Y, 2 Z) of the frame it acts in. */
  export function about(axis: 0 | 1 | 2, angle: number): AutoMovieMatrix3Tuple {
    return humanSegmentFrameAbout(axis, angle);
  }

  /**
   * The ISB joint-coordinate angles of a Z-X-Y Cardan sequence (Grood and Suntay 1983, as ISB writes the hip, knee and ankle in Wu et al.
   * 2002 and the elbow and wrist in Wu et al. 2005): `R = Rz(a) Rx(b) Ry(c)` with a about the parent's Z (flexion), b about the floating
   * axis (adduction or deviation) and c about the child's Y (axial rotation), radians. From the product,
   * `R[2][1] = sin b`, `R[0][1] = -sin a cos b`, `R[1][1] = cos a cos b`, `R[2][0] = -cos b sin c`, `R[2][2] = cos b cos c`.
   */
  export function cardanZXY(
    r: AutoMovieMatrix3Tuple,
  ): IAutoMovieHumanSegmentFrame.CardanZXYResult {
    return humanSegmentFrameCardanZXY(r);
  }

  /**
   * The ISB shoulder angles, a Y-X-Y Euler sequence (Wu et al. 2005 2.4.7, the humerus relative to the thorax): `R = Ry(a) Rx(b) Ry(c)`
   * with a the plane of elevation (0 abduction, 90 degrees forward flexion), b the elevation and c the axial rotation (internal
   * positive), radians. The text writes "elevation (negative)", and its footnote 5 that the second rotation is by definition in the
   * negative direction as a consequence of the chosen axes, so the branch with b in [-pi, 0] is returned: an arm raised sideways reads
   * a plane of elevation near 0 and a negative elevation. From the product, `R[1][1] = cos b`, `R[0][1] = sin a sin b`, `R[2][1] = cos a sin b`,
   * `R[1][0] = sin b sin c`, `R[1][2] = -sin b cos c`, so with `sin b <= 0`: `a = atan2(-R[0][1], -R[2][1])`, `c = atan2(-R[1][0], R[1][2])`.
   */
  export function eulerYXY(
    r: AutoMovieMatrix3Tuple,
  ): IAutoMovieHumanSegmentFrame.EulerYXYResult {
    return humanSegmentFrameEulerYXY(r);
  }

  /** Matrix product. */
  export function multiply(
    a: AutoMovieMatrix3Tuple,
    b: AutoMovieMatrix3Tuple,
  ): AutoMovieMatrix3Tuple {
    return humanSegmentFrameMultiply(a, b);
  }

  /** Matrix times a vector. */
  export function multiplyVector(
    m: AutoMovieMatrix3Tuple,
    v: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanSegmentFrameMultiplyVector(m, v);
  }

  /** Transpose. */
  export function transpose(m: AutoMovieMatrix3Tuple): AutoMovieMatrix3Tuple {
    return humanSegmentFrameTranspose(m);
  }

  /** The identity rotation. */
  export const IDENTITY = HUMAN_SEGMENT_FRAME_IDENTITY;

  /** Midpoint. */
  export function mid(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanSegmentFrameMid(a, b);
  }

  /** Difference. */
  export function sub(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.sub(a, b);
  }

  /** Sum. */
  export function add(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.add(a, b);
  }

  /** Multiple. */
  export function scale(
    a: AutoMovieVector3Tuple,
    s: number,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.scale(a, s);
  }

  /** Scalar product. */
  export function dot(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return AutoMovieGeometrySolidVector.dot(a, b);
  }

  /** Right-handed vector product. */
  export function cross(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.cross(a, b);
  }

  /** Unit vector; a zero vector has no direction and is refused. */
  export function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return humanSegmentFrameUnit(a);
  }

  /** `a` made square to the unit `n`, unit; `a` along `n` has no square part and is refused. */
  export function perpendicular(
    a: AutoMovieVector3Tuple,
    n: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanSegmentFramePerpendicular(a, n);
  }
}
