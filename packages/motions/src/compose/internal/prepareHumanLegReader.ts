import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { formHumanLegGoal } from "./formHumanLegGoal";

/*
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
  const forward: IAutoMovieVector3 = humanFrameForward(humanFootHeading(fixed));
  const rest: IAutoMovieVector3 = {
    ...body.rest[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!,
  };
  const contact: IAutoMovieVector3 | undefined = mayPlant
    ? prepareHumanFootOffset(body, side, "mtp")()
    : undefined;
  const knee: ReturnType<typeof AutoMovieMotionHumanBend.prepareKnee> =
    AutoMovieMotionHumanBend.prepareKnee(body, side);
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    planted: boolean,
  ): IAutoMovieHumanLimbGoal => {
    const bend: IAutoMovieVector3 =
      Object.is(rotation.x, x) &&
      Object.is(rotation.y, y) &&
      Object.is(rotation.z, z) &&
      Object.is(rotation.w, w)
        ? AutoMovieEngineVector3.add(
            prepareHumanFramePoint({ origin: posture.root, yaw: posture.yaw })(
              rest,
            ),
            forward,
          )
        : knee(posture, humanFootHeading(rotation));
    return formHumanLegGoal(
      point,
      rotation,
      bend,
      planted && contact !== undefined ? { ...contact } : undefined,
    );
  };
}
