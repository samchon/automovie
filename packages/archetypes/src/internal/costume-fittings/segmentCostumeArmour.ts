import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { Y_AXIS } from "../playground-mechanisms/Y_AXIS";
import type { AssembleCostumeArmourModel } from "./AssembleCostumeArmourModel";
import type { AssembleCostumeArmourSlot } from "./AssembleCostumeArmourSlot";
import type { IAssembleCostumeArmourWearer } from "./IAssembleCostumeArmourWearer";
import { frameAtCostumeArmour } from "./frameAtCostumeArmour";
import { refuseCostumeArmour } from "./refuseCostumeArmour";
import { restAtCostumeArmour } from "./restAtCostumeArmour";

/**
 * The covered segment's centre frame on the rest body, world: `+Y` up the
 * segment, `+Z` toward the front.
 */
export function segmentCostumeArmour(
  slot: AssembleCostumeArmourSlot,
  body: IAssembleCostumeArmourWearer,
  model: AssembleCostumeArmourModel,
): IAutoMovieTransform {
  if (slot === "head") {
    const joint: IAutoMovieVector3 = restAtCostumeArmour(body, "head");
    const reach: number = body.measure.stature - joint.y;
    return frameAtCostumeArmour(
      AutoMovieEngineVector3.add(
        joint,
        AutoMovieEngineVector3.scale(Y_AXIS, reach / 2),
      ),
      Y_AXIS,
    );
  }
  if (slot === "chest") {
    const joint: IAutoMovieVector3 = restAtCostumeArmour(body, "chest");
    const height: number | undefined = model.dimensions.height;
    if (height === undefined || height <= 0)
      throw refuseCostumeArmour("height", model.id, "use a trunk piece with its height");
    return frameAtCostumeArmour(
      { x: joint.x, y: body.measure.shoulderHeight - height / 2, z: joint.z },
      Y_AXIS,
    );
  }
  const side: AutoMovieHumanSide = slot.startsWith("left") ? "left" : "right";
  if (slot === "leftHand" || slot === "rightHand") {
    const wrist: IAutoMovieVector3 = restAtCostumeArmour(body, slot);
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        restAtCostumeArmour(body, `${side}MiddleProximal`),
        wrist,
      ),
    );
    return frameAtCostumeArmour(
      AutoMovieEngineVector3.add(
        wrist,
        AutoMovieEngineVector3.scale(along, body.measure.hand / 2),
      ),
      AutoMovieEngineVector3.scale(along, -1),
    );
  }
  const upper: IAutoMovieVector3 = restAtCostumeArmour(body, slot);
  const lower: IAutoMovieVector3 = restAtCostumeArmour(
    body,
    slot.endsWith("Arm") ? `${side}Hand` : `${side}Foot`,
  );
  return frameAtCostumeArmour(
    AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(upper, lower), 0.5),
    AutoMovieEngineVector3.subtract(upper, lower),
  );
}
