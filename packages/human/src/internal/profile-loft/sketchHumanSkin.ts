import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFingerGirths,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanPair,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinForms } from "./IHumanSkinForms";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import type { IHumanFace } from "./face/IHumanFace";
import { drawHumanFace } from "./face/drawHumanFace";
import { floorHumanChin } from "./face/floorHumanChin";
import { prepareHumanFeatures } from "./face/prepareHumanFeatures";
import type { IHumanTrunk } from "./limb/IHumanTrunk";
import { drawHumanArms } from "./limb/drawHumanArms";
import { layHumanTrunk } from "./limb/layHumanTrunk";
import { prepareHumanSections } from "./limb/prepareHumanSections";
import { sketchHumanBody } from "./limb/sketchHumanBody";
import { readHumanJoint } from "./readHumanJoint";

/**
 * Draw every part of one person's skin round the person's joints from the
 * person's measures alone.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param fingers The girths that were taken of single fingers.
 * @returns The parts by name, and the face with its landmarks. A right part stands beside the left one, as `<name>.right`, where the sides differ. The cavity of the mouth is not among them. The notes name each measure that no part reaches.
 */
export function sketchHumanSkin(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity,
  fingers?: IAutoMovieHumanPair<IAutoMovieHumanFingerGirths>,
  forms?: IHumanSkinForms,
  parts?: IAutoMovieHumanParts,
  factories?: IAutoMovieHumanPartFactories,
  accuracy?: number,
  readArms: drawHumanArms.Read = drawHumanArms,
): {
  readonly sketches: Readonly<Record<string, IHumanSkinSketch>>;
  readonly face: IHumanFace;
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
  readonly features?: ReturnType<typeof prepareHumanFeatures>;
} {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const accuracyMm: number = 1000 * (accuracy ?? HUMAN_SKIN_ACCURACY);
  const features: ReturnType<typeof prepareHumanFeatures> = prepareHumanFeatures(
    parts?.features,
    factories,
    joints,
    measures,
    head,
    accuracyMm,
    notes,
  );
  const body = parts?.sections?.length
    ? prepareHumanSections(
        joints,
        measures,
        forms,
        parts.sections,
        factories,
        accuracyMm,
        notes,
      )
    : undefined;
  // The head and the trunk meet on one neck, whose throat leaves the chin its floor.
  const floor: ReturnType<typeof floorHumanChin> = floorHumanChin(
    readHumanJoint(joints, "leftEye"),
    measures,
    head,
  );
  const trunk: IHumanTrunk = layHumanTrunk(
    joints,
    measures,
    notes,
    (body?.left ?? forms)?.trunk,
    floor,
  );
  const face: IHumanFace = drawHumanFace(
    joints,
    measures,
    head,
    trunk.neck,
    notes,
    forms,
    parts?.ears,
    factories,
    accuracy,
    features,
  );
  return {
    ...(features && { features }),
    face,
    notes,
    sketches: {
      ...face.sketches,
      ...sketchHumanBody(joints, measures, trunk, face.sketches.head!, notes, fingers, body?.left ?? forms, body?.right, readArms),
    },
  };
}
