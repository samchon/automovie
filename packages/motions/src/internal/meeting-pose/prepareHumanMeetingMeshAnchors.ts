import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";

import type { IAnchor as IHumanHoldMeshAnchor } from "../interaction-mesh/human-hold-mesh/IAnchor";
import type { IJoint as IHumanHoldMeshJoint } from "../interaction-mesh/human-hold-mesh/IJoint";
import { requireHumanMeetingMeshJoint } from "./requireHumanMeetingMeshJoint";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Bind the fixed joints in authored order. */
export function prepareHumanMeetingMeshAnchors(
  anchors: readonly IAutoMovieMotionHumanMeeting.IGroupMeshAnchor[],
  index: ReadonlyMap<string, number>,
  keys: readonly IAutoMovieMotionHumanMeeting.IMeshKey[],
): readonly IHumanHoldMeshAnchor[] {
  const seen: Map<number, Set<AutoMovieHumanoidBone>> = new Map();
  return anchors.map(
    (
      anchor: IAutoMovieMotionHumanMeeting.IGroupMeshAnchor,
      i: number,
    ): IHumanHoldMeshAnchor => {
      const axis: string = `anchors[${i}]`;
      const joint: IHumanHoldMeshJoint = requireHumanMeetingMeshJoint(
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
        throw createHumanMotionAbort({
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
