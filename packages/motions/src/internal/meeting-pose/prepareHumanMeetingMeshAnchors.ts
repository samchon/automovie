import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";
import { HumanHoldMesh } from "../../posture/internal/HumanHoldMesh";
import { requireHumanMeetingMeshJoint } from "./requireHumanMeetingMeshJoint";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Bind the fixed joints in authored order. */
export function prepareHumanMeetingMeshAnchors(
  anchors: readonly IAutoMovieMotionHumanMeeting.IGroupMeshAnchor[],
  index: ReadonlyMap<string, number>,
  keys: readonly IAutoMovieMotionHumanMeeting.IMeshKey[],
): readonly HumanHoldMesh.IAnchor[] {
  const seen: Map<number, Set<AutoMovieHumanoidBone>> = new Map();
  return anchors.map(
    (
      anchor: IAutoMovieMotionHumanMeeting.IGroupMeshAnchor,
      i: number,
    ): HumanHoldMesh.IAnchor => {
      const axis: string = `anchors[${i}]`;
      const joint: HumanHoldMesh.IJoint = requireHumanMeetingMeshJoint(
        anchor,
        axis,
        index,
        keys,
      );
      let bones: Set<AutoMovieHumanoidBone> | undefined = seen.get(joint.role);
      if (bones === undefined) {
        bones = new Set();
        seen.set(joint.role, bones);
      }
      if (bones.has(joint.bone))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis,
          value: anchor.bone,
          reason: "this role's joint already has an anchor",
          fix: "give that joint one fixed point",
        });
      bones.add(joint.bone);
      return { ...joint, point: anchor.point };
    },
  );
}
