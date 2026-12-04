import { prepareHips } from "./prepareHips";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";
import {
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type {
  IPrepareHumanFloorRestRest,
} from "../../posture/internal/IPrepareHumanFloorRestRest";
import { prepareHumanFloorRest } from "../../posture/internal/prepareHumanFloorRest";
import {
  prepareHumanSampledTrajectory,
} from "../../posture/internal/prepareHumanSampledTrajectory";
import {
  HUMAN_ARM_TRAJECTORY_TOLERANCE,
} from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareFloorArmSampleCount } from "./prepareFloorArmSampleCount";

/*
 * Prepare a transition between two fixed postures written by joint angles
 * alone: every joint's angles, the heading the short way round and the tips
 * go by the weight, and the hips joint travels on the straight line between
 * its two places, the root following from it. Carrying the root instead would
 * swing the hips through the air between two tilted bodies, whose roots lie
 * far from their hips. Where the blended angles would put a limb deeper under
 * the floor than the two ends have it, the body is raised by the difference
 * (`prepareHumanFloorRest`). That rise is solved here at evenly spaced
 * weights, as many as keep every arm within the audit's allowance between two
 * of them (`floorArmRoom.count`), and read between them from a knot trajectory
 * (`prepareHumanKnotTrajectory`, Flash and Hogan's minimum-jerk path), so a read
 * evaluates closed forms only.
 */
export function prepareFloorEntryBlend(
  body: IAutoMovieMotionHumanBody,
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
): (weight: number) => IAutoMovieMotionHumanPosture {
  const interpolate: (
    weight: number,
  ) => IAutoMovieMotionHumanPosture["joints"] = prepareHumanShapeBlend(
    from.joints,
    to.joints,
  );
  const turn: number = AutoMovieEngineMath.wrapDegrees(to.yaw - from.yaw);
  const hips: ReturnType<typeof prepareHips> = prepareHips(body);
  const hipsAt: (weight: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(hips(from), hips(to));
  const pitching: number = to.pitch - from.pitch;
  const rolling: number = to.roll - from.roll;
  const hipsRest: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.hips]!;
  function carried(weight: number): IAutoMovieMotionHumanPosture {
    const heading: Pick<
      IAutoMovieMotionHumanPosture,
      "yaw" | "pitch" | "roll"
    > = {
      yaw: from.yaw + turn * weight,
      pitch: from.pitch + pitching * weight,
      roll: from.roll + rolling * weight,
    };
    return {
      ...heading,
      root: AutoMovieEngineVector3.subtract(
        hipsAt(weight),
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(heading),
          hipsRest,
        ),
      ),
      joints: interpolate(weight),
      limbs: {},
    };
  }

  // The floor is a constraint on the way: angles blended between two
  // postures that rest on the floor can dip a limb under it, so the body is
  // raised by whatever sinks deeper than the two ends themselves do.
  const floor: (
    posture: IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => IPrepareHumanFloorRestRest = prepareHumanFloorRest(body);
  const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
  function sunk(posture: IAutoMovieMotionHumanPosture): number {
    return Math.max(
      0,
      floor({ ...posture, limbs: {} }, project).floor - posture.root.y,
    );
  }
  const sunkFrom: number = sunk(from);
  const sinking: number = sunk(to) - sunkFrom;
  // The rise at knots AutoKnots places over the blend's weight (Vitenti et
  // al. 2024, arXiv:2412.13423) to the limb solver's millimetre
  // (`HUMAN_ARM_TRAJECTORY_TOLERANCE`), no finer than the blend's
  // clearance readings (`floorArmRoom.count`) space them.
  const rising: (weight: number) => number[] = prepareHumanSampledTrajectory({
    start: 0,
    end: 1,
    sample: (w: number): number[] => [
      w <= 0 || w >= 1
        ? 0
        : Math.max(0, sunk(carried(w)) - (sunkFrom + sinking * w)),
    ],
    tolerance: {
      kind: "absolute",
      absolute: HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000,
    },
    step: 1 / prepareFloorArmSampleCount(body)(from, to),
  });
  return (weight: number): IAutoMovieMotionHumanPosture => {
    if (weight <= 0) return from;
    if (weight >= 1) return to;
    const posture: IAutoMovieMotionHumanPosture = carried(weight);
    const rise: number = Math.max(0, rising(weight)[0]!);
    return rise === 0
      ? posture
      : { ...posture, root: { ...posture.root, y: posture.root.y + rise } };
  };
}
