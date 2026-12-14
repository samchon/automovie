import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { UP } from "../world-axes/UP";
import type { AssembleCostumeArmourSlot } from "./AssembleCostumeArmourSlot";
import type { IAssembleCostumeArmourWearer } from "./IAssembleCostumeArmourWearer";
import { frameAtCostumeArmour } from "./frameAtCostumeArmour";
import { restAtCostumeArmour } from "./restAtCostumeArmour";

/**
 * The covered segment's centre frame on the rest body, world: `+Y` up the
 * segment, `+Z` toward the front.
 */
export function segmentCostumeArmour(
  slot: AssembleCostumeArmourSlot,
  body: IAssembleCostumeArmourWearer,
  record: AutoMovieArchetypeArmour.IRecord,
): AutoMovieArchetype.IAdmission<IAutoMovieTransform> {
  const start = restAtCostumeArmour(body, slot);
  if (!start.success) return start;
  const joint: IAutoMovieVector3 = start.value;
  if (slot === "head") {
    const reach: number = body.measure.stature - joint.y;
    return {
      success: true,
      value: frameAtCostumeArmour(
        AutoMovieCoreVector3.add(
          joint,
          AutoMovieCoreVector3.scale(UP, reach / 2),
        ),
        UP,
      ),
    };
  }
  if (slot === "chest") {
    return {
      success: true,
      value: frameAtCostumeArmour(
        {
          x: joint.x,
          y: body.measure.shoulderHeight - record.height / 2,
          z: joint.z,
        },
        UP,
      ),
    };
  }
  const side: AutoMovieHumanSide = slot.startsWith("left") ? "left" : "right";
  if (slot === "leftHand" || slot === "rightHand") {
    const wrist: IAutoMovieVector3 = joint;
    const finger = restAtCostumeArmour(body, `${side}MiddleProximal`);
    if (!finger.success) return finger;
    const along: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(finger.value, wrist),
    );
    return {
      success: true,
      value: frameAtCostumeArmour(
        AutoMovieCoreVector3.add(
          wrist,
          AutoMovieCoreVector3.scale(along, body.measure.hand / 2),
        ),
        AutoMovieCoreVector3.scale(along, -1),
      ),
    };
  }
  const foot = restAtCostumeArmour(
    body,
    slot.endsWith("Arm") ? `${side}Hand` : `${side}Foot`,
  );
  if (!foot.success) return foot;
  return {
    success: true,
    value: frameAtCostumeArmour(
      AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.add(joint, foot.value),
        0.5,
      ),
      AutoMovieCoreVector3.subtract(joint, foot.value),
    ),
  };
}
