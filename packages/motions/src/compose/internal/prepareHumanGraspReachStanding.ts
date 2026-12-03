import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameHeading } from "../../posture/internal/humanFrameHeading";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";

/*
 * Where another person's arm is predicted from and how a grip turns about its
 * handle: the standing posture a person settles into, and a target turned about
 * its wrapped axis. `HumanGrasp` passes these through by name.
 */

/*
 * The standing posture a person settles into from where they stand: the stand
 * law's posture centred over the person's displayed feet, facing the way the
 * pelvis faces. A law predicting another person's arm (a handshake's partner,
 * a handover's receiver) reads it, so the prediction starts from the same
 * root the partner's own stand law will hold.
 * Parameter body: The person's body.
 * Returns: The reader of the posture from the person's displayed world bones.
 */
export function prepareHumanGraspReachStanding(
  body: IAutoMovieMotionHumanBody,
): (
  bones: readonly (
    | Pick<IAutoMovieResolvedBone, StandingBonesEntry>
    | undefined
  )[],
) => IAutoMovieMotionHumanPosture {
  const restL: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!;
  const restR: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.rightFoot]!;
  const middle: IAutoMovieVector3 = {
    x: (restL.x + restR.x) / 2,
    y: 0,
    z: (restL.z + restR.z) / 2,
  };
  const stand: ReturnType<typeof prepareStandPosture> =
    prepareStandPosture(body);
  return (
    bones: readonly (
      | Pick<IAutoMovieResolvedBone, StandingBonesEntry>
      | undefined
    )[],
  ): IAutoMovieMotionHumanPosture => {
    const yaw: number = humanFrameHeading(
      bones[AutoMovieEngineBoneIndex.hips]!.worldRotation,
    );
    const l: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
    const r: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition;
    const centre: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw,
    })(middle);
    return stand(
      { x: (l.x + r.x) / 2 - centre.x, y: 0, z: (l.z + r.z) / 2 - centre.z },
      yaw,
    );
  };
}

/*
 * The alternatives of `StandingBonesEntry`'s site.
 */
type StandingBonesEntry = "worldPosition" | "worldRotation";
