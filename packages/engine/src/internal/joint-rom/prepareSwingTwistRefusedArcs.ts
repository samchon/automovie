import type {
  IAutoMovieAngleRange,
  IAutoMovieBoxExcludedSwivels,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistLimit,
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineRomTolerance } from "../../rom/AutoMovieEngineRomTolerance";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineSwingTwistBasis } from "../../kinematics/AutoMovieEngineSwingTwistBasis";
import { AutoMovieEngineSwingTwistRegion } from "../../kinematics/AutoMovieEngineSwingTwistRegion";
import { AutoMovieEngineSwivelArcs } from "../../kinematics/AutoMovieEngineSwivelArcs";
import { prepareReadsSwingTwistFrame } from "./prepareReadsSwingTwistFrame";

/**
 * Prepare the arcs of swivels a joint's swing-twist range provably refuses, merged
 * (`AutoMovieEngineSwivelArcs.union`), for a joint whose bone-local rotation is a fixed
 * rotation turned about a fixed axis by the swivel: the twist past its rig
 * interval and the swing past the region's greatest radius, each the arc where
 * one sinusoid of the swivel exceeds `MARGIN`, as `swingTwistExcludedSwivels`
 * states them (Tolani, Goswami and Badler 2000, section 3.2.3: a joint limit
 * maps to an interval of the swivel).
 * Parameter props: The joint; `joint` is the frame the range reads it in.
 * Returns: A reader of the merged refused arcs, degrees, from the joint's
 * rotation by swivel; every swivel when they cover a turn; none for a joint
 * without a swing-twist gate, without `joint`, or read on another basis or rest
 * frame than the range's own.
 */
export function prepareSwingTwistRefusedArcs(
  props: Omit<IAutoMovieBoxExcludedSwivels.IProps, "rotation">,
): (
  rotation: IAutoMovieBoxExcludedSwivels.IProps["rotation"],
) => IAutoMovieSwivelArcs.IArc[] | "all" {
  const constraint: IAutoMovieJointConstraint | null = props.constraint;
  const gate: IAutoMovieSwingTwistLimit | null | undefined =
    constraint?.swingTwist;
  const joint: IAutoMovieJointRotationFrame | undefined = props.joint;
  if (
    constraint === null ||
    gate === null ||
    gate === undefined ||
    joint === undefined ||
    !prepareReadsSwingTwistFrame(joint)(props.basis, props.frame)
  )
    return (): [] => [];
  const u: IAutoMovieVector3 = (
    joint.swing ?? AutoMovieEngineSwingTwistBasis.of(joint.axes)
  ).u;

  // The twist past its rig interval, read on the half twist.
  const twist: IAutoMovieAngleRange = gate.twist;
  const rigTwist: (clinical: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToRigAngle(joint.frame?.twist);
  const ends: number[] = [twist.min, twist.max].map(
    (clinical: number): number => rigTwist(clinical)!,
  );
  const lo: number =
    (Math.min(...ends) / 2) * AutoMovieEngineQuaternion.DEG2RAD;
  const hi: number =
    (Math.max(...ends) / 2) * AutoMovieEngineQuaternion.DEG2RAD;
  const limited: boolean = hi - lo < Math.PI;
  const hiCosine: number = Math.cos(hi);
  const hiSine: number = Math.sin(hi);
  const loCosine: number = Math.cos(lo);
  const loSine: number = Math.sin(lo);

  // The swing past the region's greatest radius.
  const greatest: number = (
    joint.region ?? AutoMovieEngineSwingTwistRegion.prepare(constraint, joint)
  ).greatest;
  const bounded: boolean = greatest < 180;
  const greatestCosine: number = Math.cos(
    greatest * AutoMovieEngineQuaternion.DEG2RAD,
  );
  return (
    rotation: IAutoMovieBoxExcludedSwivels.IProps["rotation"],
  ): IAutoMovieSwivelArcs.IArc[] | "all" => {
    // The rotation's half-angle readings and its rest direction's cosine at
    // swivels 0, 90 and 180.
    const sampled: ISample[] = [0, 90, 180].map((swivel: number): ISample => {
      const q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
        rotation(swivel),
      );
      return {
        s: q.x * u.x + q.y * u.y + q.z * u.z,
        w: q.w,
        d: AutoMovieEngineVector3.dot(
          u,
          AutoMovieEngineQuaternion.rotateVector(q, u),
        ),
      };
    });
    const turned: IAutoMovieSwivelArcs.IArc | "all" | null = limited
      ? refused(
          sampled.map(
            ({ s, w }: ISample): number =>
              (s * hiCosine - w * hiSine) * (s * loCosine - w * loSine),
          ),
        )
      : null;
    if (turned === "all") return "all";
    const swung: IAutoMovieSwivelArcs.IArc | "all" | null = bounded
      ? refused(sampled.map(({ d }: ISample): number => greatestCosine - d))
      : null;
    if (swung === "all") return "all";
    return AutoMovieEngineSwivelArcs.union([
      ...(turned === null ? [] : [turned]),
      ...(swung === null ? [] : [swung]),
    ]);
  };
}

/**
 * The swivels at which the sinusoid of three readings, at swivels 0, 90 and 180,
 * exceeds the margin.
 */
function refused(
  readings: readonly number[],
): IAutoMovieSwivelArcs.IArc | "all" | null {
  return AutoMovieEngineSwivelArcs.above(
    AutoMovieEngineSwivelArcs.fitted(readings[0]!, readings[1]!, readings[2]!),
    MARGIN,
  );
}

/**
 * The rotation's half-angle readings and its rest direction's cosine at one
 * swivel.
 */
interface ISample {
  /**
   * The quaternion's vector part along the rest direction.
   */
  s: number;

  /**
   * The quaternion's scalar part.
   */
  w: number;

  /**
   * The rest direction's cosine with its image.
   */
  d: number;
}

/**
 * How far past a bound, in sine or cosine units, a reading must lie to be
 * refused: the joints' tolerance (`AutoMovieEngineRomTolerance`) in radians, past the
 * rounding of every step.
 */
const MARGIN: number = (AutoMovieEngineRomTolerance * Math.PI) / 180;
