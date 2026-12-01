import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HUMAN_TARGET_DEFAULTS } from "./HUMAN_TARGET_DEFAULTS";
import { HUMAN_TARGET_TRUNK } from "./HUMAN_TARGET_TRUNK";
import { prepareResolveHumanTarget } from "./resolveHumanTarget";

/*
 * A region of a target as a frame: a person's region or a prop's point through
 * the context's aim, a trunk or head region of the performer on the posture,
 * and a limb region of the performer on the entry pose, which a touch that does
 * not move that limb leaves where it was.
 * Parameter context: The action's context.
 * Parameter target: The target.
 * Parameter entry: The supplier of the bones to read a region off the trunk on (the
 * entry pose's), called only for such a region.
 * Returns: The point and the outward normal at film seconds, on the posture so
 * far.
 */
export function prepareTouchRegionFrame(
  context: Pick<IAutoMovieMotionHumanActionContext, "aim" | "body">,
  target: IAutoMovieMotionTarget,
  entry: TouchRegionFrameEntry,
): (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
) => Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal"> {
  if (target.kind === "self") {
    const frame: IAutoMovieHumanoidSurfaces.IFrame =
      context.body.surfaces.regions[target.region];
    if (!HUMAN_TARGET_TRUNK.includes(frame.bone)) {
      const bone: number = AutoMovieEngineBoneIndex[frame.bone];
      const place: (
        bone: IAutoMovieResolvedBone,
      ) => IAutoMovieHumanoidSurfaces.IPlaceResult =
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          frame,
        );
      // The bones are read only here, so a region on the trunk never calls
      // the supplier.
      return (): Pick<
        IAutoMovieMotionHumanTarget.IPlace,
        "point" | "normal"
      > => {
        const placed: IAutoMovieHumanoidSurfaces.IPlaceResult = place(
          entry()[bone]!,
        );
        return { point: placed.point, normal: placed.normal };
      };
    }
  }
  return prepareResolveHumanTarget(
    context,
    target,
    HUMAN_TARGET_DEFAULTS.ahead,
  );
}

/*
 * The supplier of the bones a region off the trunk is read on.
 */
type TouchRegionFrameEntry = () => IAutoMovieResolvedBones;
