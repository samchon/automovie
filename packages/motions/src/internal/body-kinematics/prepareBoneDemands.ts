import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IHumanPoseBones } from "./IHumanPoseBones";
import { preparePoseBones } from "./preparePoseBones";

/**
 * Share immutable rig projections while binding a display. Each batch or
 * performance owns its selections. Samples belong to each caller.
 */
export function prepareBoneDemands(): typeof preparePoseBones {
  type Rig = IAutoMovieMotionHumanBody["poseResolution"];
  interface ISelection {
    readonly rig: Rig;
    readonly prepare: Rig["prepareBones"];
    readonly readers: Map<string, IHumanPoseBones>;
  }
  const bodies: WeakMap<IAutoMovieMotionHumanBody, ISelection> = new WeakMap();
  return (
    body: IAutoMovieMotionHumanBody,
    requested?: readonly AutoMovieHumanoidBone[],
  ): IHumanPoseBones => {
    if (requested === undefined) return preparePoseBones(body);
    const rig: Rig = body.poseResolution;
    const prepare: Rig["prepareBones"] = rig.prepareBones;
    let selection: ISelection | undefined = bodies.get(body);
    if (
      selection === undefined ||
      selection.rig !== rig ||
      selection.prepare !== prepare
    ) {
      selection = { rig, prepare, readers: new Map() };
      bodies.set(body, selection);
    }
    // Bone names are a closed vocabulary without commas. Preserve order.
    const key: string = requested.join(",");
    const known: IHumanPoseBones | undefined = selection.readers.get(key);
    if (known !== undefined) return known;
    const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand = prepare.call(
      rig,
      requested,
    );
    const reader: IHumanPoseBones = (
      pose: IAutoMoviePose,
    ): IAutoMovieResolvedBones => demand.map(pose);
    selection.readers.set(key, reader);
    return reader;
  };
}
