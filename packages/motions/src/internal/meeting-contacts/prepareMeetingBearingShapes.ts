import type { IAutoMovieMotionHumanBody, IAutoMovieResolvedBones, IAutoMovieMotionHumanColliders } from "@automovie/interface";
import type { IHumanMeetingBearingShape } from "./IHumanMeetingBearingShape";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { meetingBearingRefusal } from "./meetingBearingRefusal";
import { AutoMovieEnginePhysics } from "@automovie/engine";

export function prepareMeetingBearingShapes(body: IAutoMovieMotionHumanBody, bones: IAutoMovieResolvedBones): IHumanMeetingBearingShape[] {
  const placed = prepareHumanColliderPlacement(body)(bones);
  if (placed.length !== body.colliders.segments.length || placed.length === 0)
    throw meetingBearingRefusal("affordance", "holds[0]", body.skeleton.id, "the hold needs both displayed collision profiles");
  return placed.flatMap(
    ({ bone, pose, shapes }: IAutoMovieMotionHumanColliders.IPlaced): IHumanMeetingBearingShape[] =>
      shapes.map(
        (shape): IHumanMeetingBearingShape => ({
          bone,
          pose,
          shape,
          bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(pose),
        }),
      ),
  );
}
