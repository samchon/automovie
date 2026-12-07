import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanVariation,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import {
  prepareHumanBodyFitFit,
} from "./prepareHumanBodyFitFit";
import {
  prepareResolveHumanPosture,
} from "../body-kinematics/prepareResolveHumanPosture";
import {
  AutoMovieMotionHumanVariation,
} from "../../authoring/AutoMovieMotionHumanVariation";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { fitTarget } from "./fit-authored-human-pose/fitTarget";
import { refuse } from "./fit-authored-human-pose/refuse";

/** Fit an authored pose against its supports and measured relations. */
export function fitAuthoredHumanPose(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPose.IFit,
): IAutoMovieMotionHumanPose.IFitted {
  if (props.holds.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "holds",
      value: 0,
      reason: "a fit needs a support to stand on",
      fix: "give at least one hold",
    });
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const targets: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = props.holds.map(
    (hold: IAutoMovieMotionHumanPose.IFitHold): IAutoMovieMotionHumanBodyFitTypes.ITarget =>
      fitTarget(context, hold, props.hands),
  );
  const seed: IAutoMovieMotionHumanPosture = props.seed ?? context.entry.posture;
  const resolved: IAutoMoviePose = prepareResolveHumanPosture(body)(
    seed,
  ).pose;
  const fitting: ReturnType<typeof prepareHumanBodyFitFit> =
    prepareHumanBodyFitFit({ body });
  const angles: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of resolved.joints)
    angles[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  const posture: IAutoMovieMotionHumanPosture = {
    ...seed,
    joints: {
      ...angles,
      ...(props.hands?.left === undefined
        ? {}
        : HumanHandShape("left", props.hands.left)),
      ...(props.hands?.right === undefined
        ? {}
        : HumanHandShape("right", props.hands.right)),
    },
    limbs: {},
  };
  // The centre's frame on the floor: its origin and its heading.
  const centreFrame: IAutoMovieRigidTransform | undefined =
    props.centre === undefined
      ? undefined
      : prepareHumanFrame(context, props.centre.of)().at(0);
  const ahead: IAutoMovieVector3 | undefined =
    centreFrame === undefined
      ? undefined
      : AutoMovieEngineVector3.normalize({
          ...AutoMovieEngineQuaternion.rotateVector(centreFrame.rotation, {
            x: 0,
            y: 0,
            z: 1,
          }),
          y: 0,
        });
  function solve(
    angles: readonly number[],
    behind: number | undefined,
  ): IAutoMovieMotionHumanBodyFitTypes.IResult {
    return fitting({
      posture,
      targets,
      angles: (props.angles ?? []).map(
        (
          angle: IAutoMovieMotionHumanPose.IFitAngle,
          i: number,
        ): IAutoMovieMotionHumanFitGoals.IAngle => ({
          points: angle.at,
          degrees: { type: "exact", value: angles[i]! },
        }),
      ),
      ...(centreFrame === undefined || ahead === undefined || behind === undefined
        ? {}
        : {
            centre: {
              point: AutoMovieEngineVector3.addScaled(
                centreFrame.position,
                ahead,
                -behind,
              ),
              axes: [{ type: "direction", direction: ahead }],
            },
          }),
    });
  }
  // The nominal values decide feasibility; the draws only move a feasible
  // fit, so a refusal never depends on the seed.
  function nominal(
    range: IAutoMovieMotionHumanVariation.IRange,
  ): IAutoMovieMotionHumanVariation.IQuantified {
    const { scatter: _scatter, ...still } = range;
    return AutoMovieMotionHumanVariation.quantity(context, { range: still });
  }
  const steady: IAutoMovieMotionHumanVariation.IQuantified[] = [
    ...(props.angles ?? []).map(
      (angle: IAutoMovieMotionHumanPose.IFitAngle): IAutoMovieMotionHumanVariation.IQuantified =>
        nominal(angle.degrees),
    ),
    ...(props.centre === undefined ? [] : [nominal(props.centre.behind)]),
  ];
  const drawn: IAutoMovieMotionHumanVariation.IQuantified[] = [
    ...(props.angles ?? []).map(
      (angle: IAutoMovieMotionHumanPose.IFitAngle): IAutoMovieMotionHumanVariation.IQuantified =>
        AutoMovieMotionHumanVariation.quantity(context, { range: angle.degrees }),
    ),
    ...(props.centre === undefined
      ? []
      : [AutoMovieMotionHumanVariation.quantity(context, { range: props.centre.behind })]),
  ];
  const count: number = props.angles?.length ?? 0;
  function values(
    quantities: readonly IAutoMovieMotionHumanVariation.IQuantified[],
  ): [number[], number | undefined] {
    return [
      quantities.slice(0, count).map(
        (q: IAutoMovieMotionHumanVariation.IQuantified): number => q.value,
      ),
      props.centre === undefined ? undefined : quantities[count]!.value,
    ];
  }
  const base: IAutoMovieMotionHumanBodyFitTypes.IResult = solve(
    ...values(steady),
  );
  if (!base.feasible) refuse(props, base);
  const same: boolean = drawn.every(
    (q: IAutoMovieMotionHumanVariation.IQuantified, i: number): boolean =>
      q.value === steady[i]!.value,
  );
  const varied: IAutoMovieMotionHumanBodyFitTypes.IResult | undefined = same
    ? undefined
    : solve(...values(drawn));
  const chosen: [IAutoMovieMotionHumanBodyFitTypes.IResult, IAutoMovieMotionHumanVariation.IQuantified[]] =
    varied !== undefined && varied.feasible
      ? [varied, drawn]
      : [base, steady];
  return {
    posture: { ...chosen[0].posture, limbs: {} },
    uses: chosen[1].map(
      (q: IAutoMovieMotionHumanVariation.IQuantified): IAutoMovieMotionHumanVariation.IUse => q.use,
    ),
  };
}
