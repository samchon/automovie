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
): {
  readonly sketches: Readonly<Record<string, IHumanSkinSketch>>;
  readonly face: IHumanFace;
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
  readonly features?: ReturnType<typeof prepareHumanFeatures>;
} {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const accuracyMm: number = 1000 * (accuracy ?? HUMAN_SKIN_ACCURACY);
  if (readLayout !== undefined && forms === undefined) {
    const trunkSections: readonly IAutoMovieHumanParts.ISection[] = parts?.sections?.filter(
      ({ region }) => HUMAN_SECTION_PARTS[region] === "trunk",
    ) ?? [];
    const shared: IHumanHeadLayout = readLayout({
      joints,
      measures,
      head,
      accuracyMm,
      ...(parts?.features?.length ? { features: parts.features } : {}),
      ...(trunkSections.length ? { trunkSections } : {}),
    });
    const features: ReturnType<typeof prepareHumanFeatures> = shared.features?.(notes);
    notes.push(...shared.featureNotes);
    const body = parts?.sections?.length
      ? prepareHumanSections(
          joints,
          measures,
          forms,
          parts.sections,
          factories,
          accuracyMm,
          notes,
          { replay: shared },
        )
      : undefined;
    const trunk: IHumanTrunk = shared.trunk;
    notes.push(...shared.trunkNotes, ...shared.headNotes);
    const laid = layHumanOpenings(
      shared.head,
      joints,
      measures,
      head,
      features,
      notes,
    );
    const { head: laidHead, lids, ...restFace } = laid;
    const drawn = drawHumanHead(laidHead, lids, restFace.mouth);
    const face: IHumanFace = {
      ...restFace,
      sketches: drawHumanOpenings(
        drawn,
        laid,
        head,
        notes,
        forms,
        parts?.ears,
        factories,
        accuracy ?? HUMAN_SKIN_ACCURACY,
        features,
      ),
    };
    return {
      ...(features && { features }),
      face,
      notes,
      sketches: {
        ...face.sketches,
        ...sketchHumanBody(joints, measures, trunk, face.sketches.head!, notes, fingers, body?.left ?? forms, body?.right, readArms, legs),
      },
    };
  }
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
      ...sketchHumanBody(joints, measures, trunk, face.sketches.head!, notes, fingers, body?.left ?? forms, body?.right, readArms, legs),
    },
  };
}
