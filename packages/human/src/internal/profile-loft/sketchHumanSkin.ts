import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanFingerGirths,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanPair,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import type { IHumanHeadLayout } from "../model/IHumanHeadLayout";
import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinForms } from "./IHumanSkinForms";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import type { IHumanFace } from "./face/IHumanFace";
import { drawHumanFace } from "./face/drawHumanFace";
import { drawHumanHead } from "./face/drawHumanHead";
import { drawHumanOpenings } from "./face/drawHumanOpenings";
import { floorHumanChin } from "./face/floorHumanChin";
import { layHumanOpenings } from "./face/layHumanOpenings";
import { prepareHumanFeatures } from "./face/prepareHumanFeatures";
import { HUMAN_SECTION_PARTS } from "./limb/HUMAN_SECTION_PARTS";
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
 * @param legs Independent inseam and midpatella heights, in millimetres.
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
  readLayout?: IHumanHeadLayout.Read,
  legs?: IAutoMovieHumanExtremityDimensions["legs"],
  phase?: (name: string) => void,
  notes: IAutoMovieConstructionDiagnostic[] = [],
): {
  readonly sketches: Readonly<Record<string, IHumanSkinSketch>>;
  readonly face: IHumanFace;
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
  readonly features?: ReturnType<typeof prepareHumanFeatures>;
} {
  const accuracyMm: number = 1000 * (accuracy ?? HUMAN_SKIN_ACCURACY);
  let shared: IHumanHeadLayout | undefined;
  if (readLayout !== undefined && forms === undefined) {
    const trunkSections: readonly IAutoMovieHumanParts.ISection[] = parts?.sections?.filter(
      ({ region }) => HUMAN_SECTION_PARTS[region] === "trunk",
    ) ?? [];
    phase?.("human.sharedLayout");
    shared = readLayout({
      joints,
      measures,
      head,
      accuracyMm,
      ...(parts?.features?.length ? { features: parts.features } : {}),
      ...(trunkSections.length ? { trunkSections } : {}),
    });
  }

  const features: ReturnType<typeof prepareHumanFeatures> = shared
    ? shared.features?.(notes)
    : prepareHumanFeatures(parts?.features, factories, joints, measures, head, accuracyMm, notes);
  if (shared) notes.push(...shared.featureNotes);
  const body: ReturnType<typeof prepareHumanSections> | undefined = parts?.sections?.length
    ? prepareHumanSections(joints, measures, forms, parts.sections, factories, accuracyMm, notes,
        shared ? { replay: shared } : undefined)
    : undefined;

  // Both routes use the same measured neck, opening operands and body
  // assembly. A shared layout already contains the fitted skull and trunk.
  let trunk: IHumanTrunk;
  let face: IHumanFace;
  if (shared) {
    trunk = shared.trunk;
    notes.push(...shared.trunkNotes, ...shared.headNotes);
    phase?.("human.sketchFace");
    const laid = layHumanOpenings(shared.head, joints, measures, head, features, notes);
    const { head: laidHead, lids, ...restFace } = laid;
    face = {
      ...restFace,
      sketches: drawHumanOpenings(
        drawHumanHead(laidHead, lids, restFace.mouth, accuracyMm), laid, head, notes, forms,
        parts?.ears, factories, accuracy ?? HUMAN_SKIN_ACCURACY, features,
      ),
    };
  } else {
    phase?.("human.fitTrunk");
    const floor: ReturnType<typeof floorHumanChin> = floorHumanChin(
      readHumanJoint(joints, "leftEye"), measures, head, undefined, undefined, readHumanJoint(joints, "rightEye"),
    );
    trunk = layHumanTrunk(joints, measures, notes, (body?.left ?? forms)?.trunk, floor);
    phase?.("human.sketchFace");
    face = drawHumanFace(
      joints, measures, head, trunk.neck, notes, forms, parts?.ears, factories, accuracy, features,
    );
  }
  phase?.("human.sketchBody");
  const drawn = sketchHumanBody(
    joints, measures, trunk, face.sketches.head!, notes, fingers, body?.left ?? forms,
    body?.right, readArms, legs, accuracyMm,
  );
  // The shoulder drawing replaces the radial wall. Keep the centre used
  // by seatHumanHead with the in-process trunk, outside its serialized rows.
  if (trunk.tube.over.centre)
    Object.defineProperty(drawn.trunk!, "neckCentre", { value: trunk.tube.over.centre });
  return {
    ...(features && { features }),
    face,
    notes,
    sketches: { ...face.sketches, ...drawn },
  };
}
