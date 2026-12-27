import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures, IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import { floorHumanChin } from "../../profile-loft/face/floorHumanChin";
import type { IHumanNeck } from "../../profile-loft/limb/IHumanNeck";
import { layHumanTrunk } from "../../profile-loft/limb/layHumanTrunk";
import { readHumanJoint } from "../../profile-loft/readHumanJoint";

/** Lay the neck of a person as the product does, whose throat leaves the chin its floor. A head on another neck is another person's. */
export function layHumanTestNeck(joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity): IHumanNeck {
  return layHumanTrunk(joints, measures, [], undefined, floorHumanChin(readHumanJoint(joints, "leftEye"), measures, head)).neck;
}
