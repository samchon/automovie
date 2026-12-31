import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../../model";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanNeck } from "../limb/IHumanNeck";
import type { IHumanFace } from "./IHumanFace";
import { drawHumanHead } from "./drawHumanHead";
import { drawHumanOpenings } from "./drawHumanOpenings";
import { layHumanFace } from "./layHumanFace";
import type { prepareHumanFeatures } from "./prepareHumanFeatures";

/**
 * Draw the head of one person with its nose, lids, lips and ears from the
 * person's measures. An ear or an eye of the right side is drawn by itself only
 * where it differs from the left one.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param neck The person's neck, on which the head stands.
 * @param notes Takes what the head does not reach.
 */
export function drawHumanFace(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, identity: IAutoMovieHumanHeadIdentity,
  neck: IHumanNeck, notes: IAutoMovieConstructionDiagnostic[], forms?: Pick<IHumanSkinForms, "head" | "ear">,
  ears?: IAutoMovieHumanParts["ears"],
  factories?: IAutoMovieHumanPartFactories,
  accuracy: number = HUMAN_SKIN_ACCURACY,
  features?: ReturnType<typeof prepareHumanFeatures>,
): IHumanFace {
  const accuracyMm = 1000 * accuracy;
  const laid = layHumanFace(
    joints,
    measures,
    identity,
    neck,
    notes,
    forms?.head,
    features,
    accuracyMm,
  );
  const { head, lids, ...face } = laid;
  const drawn = drawHumanHead(head, lids, face.mouth, accuracyMm);
  return {
    ...face,
    sketches: drawHumanOpenings(
      drawn,
      laid,
      identity,
      notes,
      forms,
      ears,
      factories,
      accuracy,
      features,
    ),
  };
}
