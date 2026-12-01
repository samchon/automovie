import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/*
 * The pelvis's floor place the body goes down over: the hips joint of the
 * posture it starts from, the stand or the posture the entry displays.
 *
 * Part of `lieDown.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `hips`.
 */
export function lieDownHips(prepared: ILieDownHipsPrepared): IAutoMovieVector3 {
  const { from, body }: ILieDownHipsPrepared = prepared;
  return AutoMovieEngineVector3.add(
    from.root,
    AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(from),
      body.rest[AutoMovieEngineBoneIndex.hips]!,
    ),
  );
}

/*
 * The `hips` of `lieDown.plan`, built from what that plan prepared.
 */

/*
 * What `lieDown.plan` prepared for its `hips`.
 */
export interface ILieDownHipsPrepared {
  /*
   * The `from` `lieDown.plan` prepared.
   */
  from: IAutoMovieMotionHumanPosture;

  /*
   * The `body` `lieDown.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;
}
