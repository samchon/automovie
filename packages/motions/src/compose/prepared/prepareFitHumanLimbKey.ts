import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareFitHumanLimb } from "../../posture/internal/prepareFitHumanLimb";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import { prepareFitHumanLimbKeyContact } from "./prepareFitHumanLimbKeyContact";
import { prepareFrameHumanBone } from "./prepareFrameHumanBone";
import { worldHumanLimbGoal } from "./worldHumanLimbGoal";

/*
 * One key's fit, its goal carried from the input's frame into the world. A fit
 * that refuses refuses the track with the same refusal, its axis prefixed by
 * the key's index; a fit with no seed (a chain that is not hinged) is refused
 * as `reach`. Reuse a key's verified swivel and twist when already available.
 */
export function prepareFitHumanLimbKey(
  props: Pick<
    IHumanLimbTrackKeys,
    "input" | "limb" | "body" | "work" | "command" | "wristAngles"
  >,
): (key: IHumanLimbKey, index: number) => FittedHumanLimbKey {
  const { input, limb, body, command }: typeof props = props;
  let fit: ReturnType<typeof prepareFitHumanLimb> | undefined;
  let wrist: ReturnType<typeof prepareFrameHumanBone> | undefined;
  let close: ReturnType<typeof prepareFitHumanLimbKeyContact> | undefined;
  return (key: IHumanLimbKey, index: number): FittedHumanLimbKey => {
    if (input !== undefined && key.frame === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `keys[${index}].frame`,
        value: undefined,
        reason: `the ${limb} goal is in input "${input}", whose frame the key lacks`,
        fix: "give each key the input's world frame at its second",
      });
    if (key.fitted !== undefined) return key.fitted;
    const goal: IAutoMovieHumanLimbGoal =
      key.frame === undefined
        ? key.goal
        : worldHumanLimbGoal(key.frame, key.goal);
    props.work?.({ kind: "fit", operation: "fitHumanLimb", command });
    try {
      let fitted: IAutoMovieSeededChainFit = (fit ??= prepareFitHumanLimb(
        body,
        limb,
      ))(key.pose, goal, key.placed ?? []);
      if (fitted.seed !== null) {
        if (key.retainFittedWrist !== true)
          return props.wristAngles === true
            ? { ...fitted.seed, wristAngles: readWristAngles(fitted) }
            : fitted.seed;
        const read: ReturnType<typeof prepareFrameHumanBone> =
          (wrist ??= prepareFrameHumanBone(body, body.chains[limb]!.chain.effector));
        let world: IAutoMovieRigidTransform = read(
          body.poseResolution.read(fitted.pose),
        );
        if (
          (limb === "leftArm" || limb === "rightArm") &&
          goal.restsOwn !== undefined &&
          goal.contact !== undefined &&
          goal.rotation !== undefined
        ) {
          const anchor: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint({
            position: goal.point,
            rotation: goal.rotation,
          })(goal.contact);
          const actual: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(world)(
            goal.contact,
          );
          if (AutoMovieEngineVector3.distance(anchor, actual) > AutoMovieEngineFilmTolerance.REFINEMENT) {
            close ??= prepareFitHumanLimbKeyContact(body, limb === "leftArm" ? "left" : "right");
            props.work?.({
              kind: "fit",
              operation: "prepareFitHumanLimbKeyContact",
              command,
            });
            const candidate: IAutoMovieSeededChainFit = close(
              fitted,
              goal,
              key.placed ?? [],
            );
            if (candidate !== fitted) {
              fitted = candidate;
              world = read(body.poseResolution.read(fitted.pose));
            }
          }
        }
        return {
          ...fitted.seed!,
          ...(props.wristAngles === true ? { wristAngles: readWristAngles(fitted) } : {}),
          wrist:
            key.frame === undefined
              ? world
              : AutoMovieEngineRigidTransform.prepareRelative(key.frame)(world),
        };
      }
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      throw new AutoMovieMotionHumanRefusal({
        kind: error.kind,
        axis: `keys[${index}].${error.axis}`,
        value: error.value,
        feasible: error.feasible,
        reason: error.reason,
        fix: error.fix,
      });
    }
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: `keys[${index}].goal`,
      value: goal.point,
      reason: `the ${limb} took no swivel at its key: its chain is not hinged or is degenerate there`,
      fix: "move the goal within the limb's reach, off its root",
    });
  };

  function readWristAngles(fit: IAutoMovieSeededChainFit): IAutoMovieVector3 {
    const hand = body.chains[limb]!.chain.effector;
    for (let i: number = fit.pose.joints.length - 1; i >= 0; --i) {
      const joint: IAutoMovieJointPose = fit.pose.joints[i]!;
      if (joint.bone === hand)
        return { x: joint.flexion ?? 0, y: joint.abduction ?? 0, z: joint.twist ?? 0 };
    }
    return { x: 0, y: 0, z: 0 };
  }
}

/* A fit seed, with its wrist in key coordinates for a material contact. */
type FittedHumanLimbKey = NonNullable<IHumanLimbKey["fitted"]>;
