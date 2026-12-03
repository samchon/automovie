import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
  IAutoMovieSwingTwistBasis,
  IAutoMovieSwingTwistChartPosition,
  IAutoMovieSwingTwistRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineHumanoidRestFrame } from "../rom/AutoMovieEngineHumanoidRestFrame";
import { AutoMovieEngineBoneIndex } from "./AutoMovieEngineBoneIndex";
import { AutoMovieEngineHumanoidJointAxes } from "./AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineHumanoidSwingTwist } from "./AutoMovieEngineHumanoidSwingTwist";
import { AutoMovieEngineKinematics } from "./AutoMovieEngineKinematics";
import { AutoMovieEngineSwingTwistBasis } from "./AutoMovieEngineSwingTwistBasis";
import { AutoMovieEngineSwingTwistRegion } from "./AutoMovieEngineSwingTwistRegion";
import { placeSwingTwistChart } from "./internal/placeSwingTwistChart";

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
 * on AutoMovieEngineSwingTwistBasis.RAYS great circles leaving rest: the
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
export namespace AutoMovieEngineSwingTwistRange {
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
    const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
      skeleton === undefined
        ? AutoMovieEngineHumanoidJointAxes
        : AutoMovieEngineKinematics.skeletonJointAxes(
            skeleton,
            AutoMovieEngineHumanoidJointAxes,
          );
    return fromAxes(bone, axes[bone]);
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
    return axes === undefined
      ? undefined
      : { axes, frame: AutoMovieEngineHumanoidRestFrame[bone] };
  }

  /**
   * Prepare one frame for repeated numerical readings while its axes and
   * rest-frame records stay unchanged. Given the constraint, the frame carries
   * its swing region, built once here.
   *
   * @param joint The unchanged frame borrowed by this operation.
   * @param constraint The constraint the frame is read under, when known.
   * @returns The frame, carrying its region when a constraint is given.
   */
  export function prepare(
    bone: AutoMovieHumanoidBone,
    joint: IAutoMovieJointRotationFrame,
    constraint: IAutoMovieJointConstraint,
  ): IAutoMoviePreparedJointRotationFrame {
    // The humanoid table's own prepared frame serves its default axes and
    // constraint; any other gets its region built here, once.
    const shared: IAutoMoviePreparedJointRotationFrame | undefined = AutoMovieEngineHumanoidSwingTwist[AutoMovieEngineBoneIndex[bone]];
    return shared !== undefined &&
      shared.axes === joint.axes &&
      shared.frame === joint.frame &&
      shared.region.constraint === constraint
      ? shared
      : {
          ...joint,
          region: AutoMovieEngineSwingTwistRegion.prepare(constraint, joint),
          swing: AutoMovieEngineSwingTwistBasis.of(joint.axes),
        };
  }

  /**
   * The humanoid tables' frame of a bone, prepared for a constraint: the
   * table's own where the constraint is the bone's default, else built once.
   * For an entry that has no prepared frame of its own.
   *
   * @param bone The bone.
   * @param constraint The constraint it is read under.
   * @returns The prepared frame; none for a bone that has no axes.
   */
  export function humanoid(
    bone: AutoMovieHumanoidBone,
    constraint: IAutoMovieJointConstraint,
  ): IAutoMoviePreparedJointRotationFrame | undefined {
    const shared: IAutoMoviePreparedJointRotationFrame | undefined = AutoMovieEngineHumanoidSwingTwist[AutoMovieEngineBoneIndex[bone]];
    if (shared !== undefined && shared.region.constraint === constraint)
      return shared;
    const frame: IAutoMovieJointRotationFrame | undefined = of(bone);
    return frame === undefined ? undefined : prepare(bone, frame, constraint);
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
    const basis: IAutoMovieSwingTwistBasis.IBasis =
      joint.swing ?? AutoMovieEngineSwingTwistBasis.of(joint.axes);
    const azimuth: (direction: IAutoMovieVector3) => number =
      AutoMovieEngineSwingTwistBasis.prepareAzimuth(basis);
    const clinical: (rig: number | null) => number | null =
      AutoMovieEngineKinematics.prepareToClinicalAngle(joint.frame?.twist);
    const component: (rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion | null =
      AutoMovieEngineMath.prepareSwingTwistComponent(basis.u);
    return (q: IAutoMovieQuaternion): IAutoMovieSwingTwistRange.IReading => {
      const unit: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(q);
      const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineQuaternion.rotateVector(unit, basis.u),
      );
      // The twist alone (`swingTwist.twist`): the swing is read from the
      // direction, so its product is not formed.
      const twisted: IAutoMovieQuaternion = component(unit) ?? IDENTITY_TWIST;
      const rig: number =
        2 *
        Math.atan2(
          twisted.x * basis.u.x + twisted.y * basis.u.y + twisted.z * basis.u.z,
          twisted.w,
        ) *
        AutoMovieEngineSwingTwistBasis.DEG;
      return {
        direction,
        swing:
          Math.acos(
            AutoMovieEngineSwingTwistBasis.clamp(
              AutoMovieEngineVector3.dot(direction, basis.u),
              -1,
              1,
            ),
          ) * AutoMovieEngineSwingTwistBasis.DEG,
        azimuth: azimuth(direction),
        twist: AutoMovieEngineMath.wrapDegrees(
          clinical(AutoMovieEngineMath.wrapDegrees(rig))!,
        ),
      };
    };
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
    const twist: IAutoMovieAngleRange = constraint.swingTwist!.twist;
    const read: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieSwingTwistRange.IReading = prepareRead(joint);
    const radius: (azimuth: number) => number = prepareRadius(joint);
    const alias: (angle: number) => number =
      AutoMovieEngineMath.prepareNearestAngleAlias(twist);
    return (
      q: IAutoMovieQuaternion,
      reading: IAutoMovieSwingTwistRange.IReading = read(q),
    ): number => {
      const turned: number = alias(reading.twist);
      return (
        Math.max(0, reading.swing - radius(reading.azimuth)) +
        Math.max(0, twist.min - turned, turned - twist.max)
      );
    };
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
    const read: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieSwingTwistRange.IReading = prepareRead(joint);
    const radius: (azimuth: number) => number = prepareRadius(joint);
    const basis: IAutoMovieSwingTwistBasis.IBasis =
      joint.swing ?? AutoMovieEngineSwingTwistBasis.of(joint.axes);
    const interval: IAutoMovieAngleRange = constraint.swingTwist!.twist;
    const pointed: (
      swing: number,
      azimuthDegrees: number,
    ) => IAutoMovieVector3 =
      AutoMovieEngineSwingTwistBasis.prepareDirection(basis);
    const aim: (target: IAutoMovieVector3) => IAutoMovieQuaternion =
      AutoMovieEngineMath.prepareRotationBetween(basis.u);
    const turn: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(basis.u);
    const rig: (clinical: number | null) => number | null =
      AutoMovieEngineKinematics.prepareToRigAngle(joint.frame?.twist);
    const alias: (angle: number) => number =
      AutoMovieEngineMath.prepareNearestAngleAlias(interval);
    return (
      q: IAutoMovieQuaternion,
      reading: IAutoMovieSwingTwistRange.IReading = read(q),
    ): IAutoMovieQuaternion => {
      const turned: number = alias(reading.twist);
      const twist: number = AutoMovieEngineSwingTwistBasis.clamp(
        turned,
        interval.min,
        interval.max,
      );
      const limit: number = radius(reading.azimuth);
      if (reading.swing <= limit && twist === turned) return q;
      const swing: number = Math.min(reading.swing, limit);
      const direction: IAutoMovieVector3 =
        swing === reading.swing
          ? reading.direction
          : pointed(swing, reading.azimuth);
      return AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(aim(direction), turn(rig(twist)!)),
      );
    };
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
    const read: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieSwingTwistRange.IReading = prepareRead(joint);
    const radius: (azimuth: number) => number = prepareRadius(joint);
    const alias: (angle: number) => number =
      AutoMovieEngineMath.prepareNearestAngleAlias(constraint.swingTwist!.twist);
    return (q: IAutoMovieQuaternion): IAutoMovieSwingTwistChartPosition => {
      const reading: IAutoMovieSwingTwistRange.IReading = read(q);
      const k: number = reading.swing / radius(reading.azimuth);
      const turn: number = reading.azimuth / AutoMovieEngineSwingTwistBasis.DEG;
      return {
        x: k * Math.cos(turn),
        y: k * Math.sin(turn),
        twist: alias(reading.twist),
      };
    };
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
    return placeSwingTwistChart.prepare(joint, prepareRadius(joint));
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
    const chart: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieSwingTwistChartPosition = prepareChart(constraint, joint);
    const placed: (
      place: IAutoMovieSwingTwistChartPosition,
    ) => IAutoMovieQuaternion = preparePlaced(joint);
    return (
      a: IAutoMovieQuaternion,
      b: IAutoMovieQuaternion,
    ): ((weight: number) => IAutoMovieQuaternion) => {
      const from: IAutoMovieSwingTwistChartPosition = chart(a);
      const to: IAutoMovieSwingTwistChartPosition = chart(b);
      return (weight: number): IAutoMovieQuaternion =>
        placed({
          x: from.x + (to.x - from.x) * weight,
          y: from.y + (to.y - from.y) * weight,
          twist: from.twist + (to.twist - from.twist) * weight,
        });
    };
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
    const table: Float64Array = joint.region.table;
    return (azimuth: number): number => {
      const place: number =
        AutoMovieEngineMath.positiveModulo(azimuth, 360) /
        (360 / AutoMovieEngineSwingTwistBasis.RAYS);
      const before: number =
        Math.floor(place) % AutoMovieEngineSwingTwistBasis.RAYS;
      const after: number = (before + 1) % AutoMovieEngineSwingTwistBasis.RAYS;
      const along: number = place - Math.floor(place);
      return table[before]! + (table[after]! - table[before]!) * along;
    };
  }
}


/*
 * The twist `swingTwist` gives where the projection vanishes: the identity.
 */
const IDENTITY_TWIST: IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.identity();
