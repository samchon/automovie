import type { IAutoMovieMotionHumanMeeting } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IJoint as IHumanHoldMeshJoint } from "../interaction-mesh/human-hold-mesh/IJoint";
import { requireHumanMeetingMeshBone } from "./requireHumanMeetingMeshBone";

/** Admit a declared endpoint on the mesh cast. */
export function requireHumanMeetingMeshJoint(
  endpoint: IAutoMovieMotionHumanMeeting.IGroupMeshJoint,
  axis: string,
  index: ReadonlyMap<string, number>,
  keys: readonly IAutoMovieMotionHumanMeeting.IMeshKey[],
): IHumanHoldMeshJoint {
  const role: number | undefined = index.get(endpoint.role);
  if (role === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${axis}.role`,
      value: endpoint.role,
      feasible: { kind: "alternatives", values: [...index.keys()] },
      reason: "the contact names a role outside the key pose's cast",
      fix: "name a role that the key pose adapts",
    });
  requireHumanMeetingMeshBone(
    keys[role]!,
    endpoint.bone,
    `${axis}.bone`,
    endpoint.role,
  );
  return { role, bone: endpoint.bone };
}
