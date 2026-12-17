import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bendPrepareKnee } from "../bend/bendPrepareKnee";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { formHumanLegGoal } from "../limb-chain-placement/formHumanLegGoal";
import { readHumanReachForward } from "../reach-placement/readHumanReachForward";

/**
 * Prepare the fixed foot heading, knee rest point and bearing offset. A
 * different foot rotation keeps the ordinary knee goal on the current body.
 */
export function prepareHumanLegReader(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  fixed: IAutoMovieQuaternion,
  mayPlant: boolean = true,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  planted: boolean,
) => IAutoMovieHumanLimbGoal {
  const x: number = fixed.x;
  const y: number = fixed.y;
  const z: number = fixed.z;
  const w: number = fixed.w;
  const forward: IAutoMovieVector3 = readHumanReachForward(
    humanFootHeading(fixed),
  );
  const source: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex[`${side}LowerLeg`]]!;
  const rest: IAutoMovieVector3 = { ...source };
  const contact: IAutoMovieVector3 | undefined = mayPlant
    ? prepareHumanFootOffset(body, side, "mtp")()
    : undefined;
  const knee: ReturnType<typeof bendPrepareKnee> = bendPrepareKnee(
    body,
    side,
    0,
    source,
  );
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    planted: boolean,
  ): IAutoMovieHumanLimbGoal => {
    const matched: boolean =
      Object.is(rotation.x, x) &&
      Object.is(rotation.y, y) &&
      Object.is(rotation.z, z) &&
      Object.is(rotation.w, w);
    let bend: IAutoMovieVector3;
    if (matched) {
      const { root, yaw }: typeof posture = posture;
      const basis: IAutoMovieVector3 = AutoMovieCoreVector3.fromHeading(yaw);
      bend = {
        x: root.x + rest.x * basis.z + rest.z * basis.x + forward.x,
        y: root.y + rest.y + forward.y,
        z: root.z - rest.x * basis.x + rest.z * basis.z + forward.z,
      };
    } else bend = knee(posture, humanFootHeading(rotation));
    return formHumanLegGoal(
      point,
      rotation,
      bend,
      planted && contact !== undefined ? { ...contact } : undefined,
    );
  };
}
