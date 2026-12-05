import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanHand,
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
  prepareHumanFootOffset,
} from "../jump/prepareHumanFootOffset";
import {
  prepareResolveHumanPosture,
} from "../body-kinematics/prepareResolveHumanPosture";
import {
  AutoMovieMotionHumanVariation,
} from "../../authoring/AutoMovieMotionHumanVariation";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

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

/**
 * A fit's hold as the body fit's target: the effector's contact point on its
 * bone, held at the hold frame's origin on every axis the hold does not let
 * slide; a foot turned to the frame, a hand's surface facing into it.
 */
function fitTarget(
  context: IAutoMovieMotionHumanActionContext,
  hold: IAutoMovieMotionHumanPose.IFitHold,
  hands: IAutoMovieMotionHumanPose.IFit["hands"],
): IAutoMovieMotionHumanBodyFitTypes.ITarget {
  const frame: IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    hold.target,
  )().at(0);
  const slide: readonly ("x" | "y" | "z")[] = hold.slide ?? [];
  const axes: ("x" | "y" | "z")[] = (["x", "y", "z"] as const).filter(
    (axis: "x" | "y" | "z"): boolean => !slide.includes(axis),
  );
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const effector: IAutoMovieMotionHumanPose.IFitHold["effector"] = hold.effector;
  const left: boolean = effector.side === "left";
  if (effector.type === "foot")
    return {
      bone: left ? "leftFoot" : "rightFoot",
      point: prepareHumanFootOffset(
        context.body,
        effector.side,
        effector.point ?? "sole",
      )(),
      frame,
      goal: origin,
      axes,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  if (effector.type === "hand") {
    const surface: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
      context.body,
      effector.side,
      effector.surface ?? "palm",
      (left ? hands?.left : hands?.right) ?? "relaxed",
    )();
    return {
      bone: left ? "leftHand" : "rightHand",
      point: surface.point,
      frame,
      goal: origin,
      axes,
      // The surface's outward normal faces into the frame it presses on.
      normal: { local: surface.normal, world: { x: 0, y: -1, z: 0 } },
    };
  }
  return {
    bone: left ? "leftLowerLeg" : "rightLowerLeg",
    frame,
    goal: origin,
    axes,
  };
}
/**
 * Refuse an infeasible nominal fit by the row it misses most: a hold the
 * holds' residuals name when one is missed, else the angle or the centre.
 */
function refuse(
  props: IAutoMovieMotionHumanPose.IFit,
  result: IAutoMovieMotionHumanBodyFitTypes.IResult,
): never {
  const contacts: readonly number[] = result.residuals.map(
    (r: IAutoMovieMotionHumanBodyFitTypes.IResidual): number => r.point,
  );
  const worst: number = contacts.reduce(
    (best: number, value: number, i: number): number =>
      value > (contacts[best] ?? -Infinity) ? i : best,
    0,
  );
  const angleWorst: number = result.angles.reduce(
    (best: number, value: number, i: number): number =>
      Math.abs(value) > Math.abs(result.angles[best] ?? 0) ? i : best,
    0,
  );
  const angleMiss: number = Math.abs(result.angles[angleWorst] ?? 0);
  const centreMiss: number = result.centre;
  const missed: string = `contacts ${contacts.map((c: number): string => c.toFixed(2)).join(", ")} mm; angles ${result.angles.map((a: number): string => a.toFixed(2)).join(", ")} degrees; centre ${centreMiss.toFixed(2)} mm`;
  if ((contacts[worst] ?? 0) > FIT_CONTACT)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: `holds[${worst}]`,
      value: contacts[worst]!,
      reason: `no posture within the joint ranges meets every hold and measured relation together (${missed})`,
      fix: "bring the holds within the body's reach of one another",
    });
  if (props.centre !== undefined && centreMiss > angleMiss * FIT_CENTRE_PER_DEGREE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "centre.behind",
      value: props.centre.behind.key,
      reason: `the holds leave the centre of mass ${centreMiss.toFixed(1)} mm from its measured place (${missed})`,
      fix: "widen the measured range or move the holds",
    });
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: `angles[${angleWorst}].degrees`,
    value: props.angles?.[angleWorst]?.degrees.key ?? null,
    reason: `the holds leave the angle ${angleMiss.toFixed(1)} degrees from its measured value (${missed})`,
    fix: "widen the measured range or move the holds",
  });
}
/**
 * A hold missed by more than this many millimetres is the refusal's cause:
 * one millimetre, below a displayed pixel at any framing.
 */
const FIT_CONTACT: number = 1;
/**
 * Millimetres of centre miss weighed against one degree of angle miss when
 * both are missed: a degree at a 0.4 m limb moves its end about 7 mm.
 */
const FIT_CENTRE_PER_DEGREE: number = 7;
