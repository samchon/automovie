import type {
  IAutoMovieArticulatedRig,
  IAutoMovieCompilerFinding,
  IAutoMovieEntity,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import { slotOf } from "../entity-preparation/slotOf";
import { identity } from "../rigid-transforms/transform";
import { modelMotionJoint } from "./modelMotionJoint";

/** Use the model's admitted joint axes and link-local sites without claiming mass or a physical profile. */
export function modelMovementRig(
  id: string, joints: IAutoMovieModelProducts["joints"], sites: IAutoMovieModelProducts["sites"],
): IAutoMovieResult<IAutoMovieEntity, IAutoMovieCompilerFinding, null> {
  const bones: IAutoMovieArticulatedRig.IBone[] = [
    { bone: "root", parent: null, rest: identity(), joint: { type: "fixed" } },
  ];
  const contacts = new Map(sites.map((site) => [site.id, site.affordance]));
  try {
    for (const joint of joints) bones.push({
      bone: joint.id, parent: joint.parent ?? "root", rest: joint.rest, joint: modelMotionJoint(joint, contacts.get(joint.id)),
    });
    return {
      success: true,
      value: {
        id,
        rig: { id, bones },
        profile: null,
        bodies: [],
        sites: [...sites],
        effectors: [],
        slots: sites.flatMap(({ affordance }) => slotOf(affordance) ?? []),
      },
    };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return {
      success: false,
      value: null,
      errors: [
        {
          domain: "compiler",
          producer: "model.movementRig",
          severity: "error",
          kind: "joint",
          path: "joints",
          segments: ["joints"],
          sources: [],
          iterations: [],
          value: id,
          reason: error.message,
          expected: "admitted joint limits",
          fix: "Supply the required travel range.",
        },
      ],
    };
  }
}
