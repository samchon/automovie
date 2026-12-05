import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShapeBox,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { joints } from "./selective-set-down-grip/joints";
import { opposedPads } from "./selective-set-down-grip/opposedPads";

/** A box held between the actual opposed pads, in the wrist's frame. */
export function prepareSelectiveSetDownPinch(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  shape: IAutoMoviePhysicalShapeBox,
): Pick<IAutoMovieMotionHumanHand.IPinched, "joints" | "item"> | undefined {
  const fit = opposedPads(body, side, shape, {
    skeleton: body.skeleton.id,
    root: null,
    joints: joints(HumanHandShape(side, "flat")),
  });
  if (fit === undefined) return undefined;
  const wrist = `${side}Hand` as const;
  const shown = preparePoseBones(body, [wrist])(fit.pose)[
    AutoMovieEngineBoneIndex[wrist]
  ]!;
  const item = AutoMovieEngineRigidTransform.prepareRelative(
    AutoMovieEngineRigidTransform.bone(shown),
  )(fit.frame);
  const shaped: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of fit.pose.joints)
    shaped[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  return { item, joints: shaped };
}
