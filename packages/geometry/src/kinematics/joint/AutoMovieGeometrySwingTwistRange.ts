import {
  type AutoMovieHumanoidBone,
  type IAutoMovieJointAxes,
  type IAutoMovieJointConstraint,
  type IAutoMovieJointRotationFrame,
  type IAutoMoviePreparedJointRotationFrame,
  type IAutoMovieQuaternion,
  type IAutoMovieSkeleton,
  type IAutoMovieSwingTwistChartPosition,
  type IAutoMovieSwingTwistRange,
} from "@automovie/interface";

import { humanoidSwingTwistRange } from "../../internal/kinematics/swing-twist/humanoidSwingTwistRange";
import { prepareProjectSwingTwist } from "../../internal/kinematics/swing-twist/prepareProjectSwingTwist";
import { prepareReadSwingTwist } from "../../internal/kinematics/swing-twist/prepareReadSwingTwist";
import { prepareSwingTwistBlend } from "../../internal/kinematics/swing-twist/prepareSwingTwistBlend";
import { prepareSwingTwistChart } from "../../internal/kinematics/swing-twist/prepareSwingTwistChart";
import { prepareSwingTwistOvershoot } from "../../internal/kinematics/swing-twist/prepareSwingTwistOvershoot";
import { prepareSwingTwistPlaced } from "../../internal/kinematics/swing-twist/prepareSwingTwistPlaced";
import { prepareSwingTwistRadius } from "../../internal/kinematics/swing-twist/prepareSwingTwistRadius";
import { prepareSwingTwistRange } from "../../internal/kinematics/swing-twist/prepareSwingTwistRange";
import { swingTwistRangeFromAxes } from "../../internal/kinematics/swing-twist/swingTwistRangeFromAxes";
import { swingTwistRangeOf } from "../../internal/kinematics/swing-twist/swingTwistRangeOf";

/**
 * The range of a ball joint read by swing and twist: where the limb's long axis
 * may point, and how far the limb may turn about it.
 *
 * A joint rotation q, rest-relative in the bone's own frame, splits into a
 * twist about its rest axis u (the joint's twist axis) taken first and a swing,
 * the shortest turn carrying u to the limb's direction q u. The twist is that
 * turn's angle about u, lifted to clinical degrees by the rest frame's twist
 * map. Decomposition is singular only where the limb points at -u, the rest
 * direction's antipode.
 *
 * Swing is limited by directions the constraint's flexion/abduction intervals
 * reach with no twist (and swingDeg, when present), taken as a star about rest:
 * every direction between rest and a reached direction along their great
 * circle. A three-angle chart pinches where two angles turn about one axis (a
 * hip flexed 90 degrees, where abduction turns the thigh about itself); the
 * star fills that pinch so the flexed hip may swing aside. Its radius is stored
 * on AutoMovieCoreSwingTwistBasis.RAYS great circles leaving rest: the
 * farthest reached swing, raised where its azimuth slope exceeds SLOPE (beside
 * a ray-aligned edge with a jumping farthest reach), then linearly interpolated
 * between rays. Outside directions return along their own great circle to that
 * radius, continuously because the radius is continuous.
 *
 * Twist is clamped to the constraint's swingTwist.twist interval. A
 * circle-to-arc clamp must break somewhere: here at the turn farthest from the
 * interval on either side, which no limb reaches.
 *
 * The construction is this module's; no published method is claimed for it.
 */
export namespace AutoMovieGeometrySwingTwistRange {
  /**
   * The frame a rig's bone is read in: its clinical axes as the skeleton
   * resolves them (`skeletonJointAxes`, the bone's own declaration over the
   * humanoid table) and the humanoid rest frame; the humanoid table's axes when
   * no skeleton is given.
   *
   * @param bone The bone.
   * @param skeleton The rig; the humanoid tables alone when absent.
   * @returns The frame; none for a bone that has no axes.
   */
  export function of(
    bone: AutoMovieHumanoidBone,
    skeleton?: IAutoMovieSkeleton,
  ): IAutoMovieJointRotationFrame | undefined {
    return swingTwistRangeOf(bone, skeleton);
  }

  /**
   * Assemble a bone's swing-twist frame from axes already resolved by
   * skeletonJointAxes, retaining its canonical clinical rest frame.
   *
   * @param bone The bone whose clinical rest frame applies.
   * @param axes Its resolved axes; undefined means there is no frame.
   * @returns A fresh frame borrowing the axes and canonical rest frame, or
   *   undefined.
   */
  export function fromAxes(
    bone: AutoMovieHumanoidBone,
    axes: IAutoMovieJointAxes | undefined,
  ): IAutoMovieJointRotationFrame | undefined {
    return swingTwistRangeFromAxes(bone, axes);
  }

  /**
   * Prepare one frame for repeated numerical readings while its axes and
   * rest-frame records stay unchanged. The default humanoid frame prepares its
   * region on first use. A custom frame prepares its region here.
   *
   * @param bone The bone whose default frame may be shared.
   * @param joint The unchanged frame borrowed by this operation.
   * @param constraint The constraint the frame is read under.
   * @returns The frame, carrying its region and swing basis.
   */
  export function prepare(
    bone: AutoMovieHumanoidBone,
    joint: IAutoMovieJointRotationFrame,
    constraint: IAutoMovieJointConstraint,
  ): IAutoMoviePreparedJointRotationFrame {
    return prepareSwingTwistRange(bone, joint, constraint);
  }

  /**
   * The humanoid tables' frame of a bone, prepared for a constraint: the
   * table's own where the constraint is the bone's default, else built once.
   *
   * @param bone The bone.
   * @param constraint The constraint it is read under.
   * @returns The prepared frame; none for a bone that has no axes.
   */
  export function humanoid(
    bone: AutoMovieHumanoidBone,
    constraint: IAutoMovieJointConstraint,
  ): IAutoMoviePreparedJointRotationFrame | undefined {
    return humanoidSwingTwistRange(bone, constraint);
  }

  /**
   * Prepare a rotation's reading by swing and twist.
   *
   * @param joint The joint's axes and rest frame.
   * @returns The reader of the joint's rest-relative rotation.
   */
  export function prepareRead(
    joint: IAutoMovieJointRotationFrame,
  ): (q: IAutoMovieQuaternion) => IAutoMovieSwingTwistRange.IReading {
    return prepareReadSwingTwist(joint);
  }

  /**
   * Prepare how far a rotation lies outside a swing-twist range, degrees: the
   * swing past the region's radius on its great circle plus the twist past its
   * interval.
   *
   * @param constraint The constraint, with `swingTwist`.
   * @param joint The joint's axes and rest frame.
   * @returns The reader of the joint's rest-relative rotation, and of its
   *   reading (`prepareRead`) when the caller already has it, so a caller that
   *   also projects reads the rotation once: degrees, 0 inside the range.
   */
  export function prepareOvershoot(
    constraint: IAutoMovieJointConstraint,
    joint: IAutoMoviePreparedJointRotationFrame,
  ): (
    q: IAutoMovieQuaternion,
    reading?: IAutoMovieSwingTwistRange.IReading,
  ) => number {
    return prepareSwingTwistOvershoot(constraint, joint);
  }

  /**
   * Prepare a rotation's return into a swing-twist range: its direction brought
   * back along its great circle from the rest direction to the region's radius
   * there, and its twist clamped to its interval. A rotation inside is returned
   * unchanged.
   *
   * @param constraint The constraint, with `swingTwist`.
   * @param joint The joint's axes and rest frame.
   * @returns The reader of the joint's rest-relative rotation, and of its
   *   reading (`prepareRead`) when the caller already has it, so a caller that
   *   measured the overshoot first reads the rotation once: the rotation in
   *   range.
   */
  export function prepareProject(
    constraint: IAutoMovieJointConstraint,
    joint: IAutoMoviePreparedJointRotationFrame,
  ): (
    q: IAutoMovieQuaternion,
    reading?: IAutoMovieSwingTwistRange.IReading,
  ) => IAutoMovieQuaternion {
    return prepareProjectSwingTwist(constraint, joint);
  }

  /**
   * Prepare a rotation's place in the range's chart: its swing as a share of the
   * region's radius on its own great circle, laid out on the unit disc by its
   * azimuth (`x`, `y`), and its twist read inside the interval (`twist`). The
   * region is star-shaped about the rest direction with a radius below 180
   * degrees on every great circle (`ISwingTwist.reach`), so the region is the
   * unit disc exactly, the rest direction its centre, and the chart is
   * continuous and one to one over it: the rest direction's antipode, where a
   * direction has no azimuth and a rotation no twist, lies outside.
   *
   * @param constraint The constraint, with `swingTwist`.
   * @param joint The joint's axes and rest frame.
   * @returns The reader of the joint's rest-relative rotation: the disc
   *   coordinates and the twist, clinical degrees.
   */
  export function prepareChart(
    constraint: IAutoMovieJointConstraint,
    joint: IAutoMoviePreparedJointRotationFrame,
  ): (q: IAutoMovieQuaternion) => IAutoMovieSwingTwistChartPosition {
    return prepareSwingTwistChart(constraint, joint);
  }

  /**
   * Prepare the rotation at a place of the range's chart (`prepareChart`), its
   * inverse.
   *
   * @param joint The joint's axes and rest frame.
   * @returns The reader of the disc coordinates and the twist, clinical
   *   degrees: the joint's rest-relative rotation.
   */
  export function preparePlaced(
    joint: IAutoMoviePreparedJointRotationFrame,
  ): (place: IAutoMovieSwingTwistChartPosition) => IAutoMovieQuaternion {
    return prepareSwingTwistPlaced(joint);
  }

  /**
   * Prepare a rotation part of the way between two, blended in the range's chart
   * (`prepareChart`): the two places moved straight across the unit disc and the
   * twist straight between the two. The disc and the interval are convex, so two
   * ends inside the range give a blend inside it at every weight; the chart is
   * continuous and one to one over the region, so the blend is continuous in
   * its weight and in both ends, and meets each end exactly.
   *
   * A spherical interpolation of the two rotations leaves the region where it
   * is not convex: a shoulder carried from a hanging arm to a hand on the nape
   * ran 40 degrees outside it, and its projection onto a radius that rose from
   * 68.5 to 106.7 degrees over 16 degrees of azimuth moved the elbow 200 to 690
   * mm in a frame.
   *
   * @param constraint The constraint, with `swingTwist`.
   * @param joint The joint's axes and rest frame.
   * @returns The reader of the joint's rest-relative rotations at weight 0 and
   *   1, whose charts it reads once, and of their weight, how far from the
   *   first to the second, in [0, 1]: the rotation, inside the range when both
   *   ends are.
   */
  export function prepareBlend(
    constraint: IAutoMovieJointConstraint,
    joint: IAutoMoviePreparedJointRotationFrame,
  ): (
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ) => (weight: number) => IAutoMovieQuaternion {
    return prepareSwingTwistBlend(constraint, joint);
  }

  /**
   * Prepare the swing region's radius on one great circle, degrees, read off
   * the region's table by linear interpolation between its two nearest rays.
   *
   * @param joint The joint's axes and rest frame, carrying its region.
   * @returns The reader of the great circle, degrees about the rest direction
   *   from the flexion axis: the radius, degrees.
   */
  export function prepareRadius(
    joint: IAutoMoviePreparedJointRotationFrame,
  ): (azimuth: number) => number {
    return prepareSwingTwistRadius(joint);
  }
}
