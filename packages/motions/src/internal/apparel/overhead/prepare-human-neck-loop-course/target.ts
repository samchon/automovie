import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HUMAN_NECK_LOOP_IDENTITY as IDENTITY } from "../HUMAN_NECK_LOOP_IDENTITY";
import type { ReadOverheadHandGapTarget } from "../ReadOverheadHandGapTarget";

/** Bind the same wrist that the custody track places from a prop frame. */
export function target(local: IAutoMovieRigidTransform): ReadOverheadHandGapTarget {
  return (frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanArmTarget.ITarget => {
    const { position, rotation }: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(frame)(local);
    return {
      surface: "wrist",
      shape: "relaxed",
      offset: IDENTITY.position,
      point: position,
      rotation,
      bend: position,
    };
  };
}
