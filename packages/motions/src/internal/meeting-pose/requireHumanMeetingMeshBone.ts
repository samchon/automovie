import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Require a contact joint in the role's resolved key pose. */
export function requireHumanMeetingMeshBone(
  key: IAutoMovieMotionHumanMeeting.IMeshKey,
  bone: AutoMovieHumanoidBone,
  axis: string,
  role: string,
): void {
  if (key.bones[AutoMovieEngineBoneIndex[bone]] === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: bone,
      feasible: { kind: "alternatives", values: key.bones.flatMap(
          (each: IAutoMovieResolvedBone | undefined): string[] =>
            each === undefined ? [] : [each.bone],
        ) },
      reason: `the key pose of the role "${role}" has no joint ${bone}`,
      fix: "name a joint the role's key pose resolves",
    });
}
