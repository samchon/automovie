import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import type { IHumanHead } from "../profile-loft/face/IHumanHead";
import { floorHumanChin } from "../profile-loft/face/floorHumanChin";
import { layHumanHead } from "../profile-loft/face/layHumanHead";
import { prepareHumanFeatures } from "../profile-loft/face/prepareHumanFeatures";
import { prepareHumanHeadForm } from "../profile-loft/face/prepareHumanHeadForm";
import type { IHumanLimbForm } from "../profile-loft/limb/IHumanLimbForm";
import type { IHumanTrunk } from "../profile-loft/limb/IHumanTrunk";
import { layHumanTrunk } from "../profile-loft/limb/layHumanTrunk";
import { prepareHumanSections } from "../profile-loft/limb/prepareHumanSections";
import { readHumanJoint } from "../profile-loft/readHumanJoint";
import type { IHumanHeadLayout } from "./IHumanHeadLayout";
import type { IHumanHeadLayoutKey } from "./IHumanHeadLayoutKey";

/**
 * Lay the trunk and head once for one person, returning the opaque runtime layout
 * with its diagnostics separated by stage so both `human.jaw` and `human.skinSurface`
 * preserve exact diagnostic ordering without repeating `layHumanTrunk` or `layHumanHead`.
 */
export function layHumanHeadLayout(
  input: IHumanHeadLayoutKey,
  factories?: IAutoMovieHumanPartFactories,
): IHumanHeadLayout {
  const { joints, measures, head, accuracyMm, features: selections, trunkSections } = input;
  const featureNotes: IAutoMovieConstructionDiagnostic[] = [];
  const features: ReturnType<typeof prepareHumanFeatures> = prepareHumanFeatures(
    selections,
    factories,
    joints,
    measures,
    head,
    accuracyMm,
    featureNotes,
  );
  const sectionNotes: IAutoMovieConstructionDiagnostic[] = [];
  const sectionStarts: number[] = [];
  const trunkForm: IHumanLimbForm | undefined = trunkSections?.length
    ? prepareHumanSections(
        joints,
        measures,
        undefined,
        trunkSections,
        factories,
        accuracyMm,
        sectionNotes,
        { record: sectionStarts },
      ).left.trunk
    : undefined;
  const floor: ReturnType<typeof floorHumanChin> = floorHumanChin(
    readHumanJoint(joints, "leftEye"),
    measures,
    head,
  );
  const trunkNotes: IAutoMovieConstructionDiagnostic[] = [];
  const trunk: IHumanTrunk = layHumanTrunk(
    joints,
    measures,
    trunkNotes,
    trunkForm,
    floor,
  );
  const headNotes: IAutoMovieConstructionDiagnostic[] = [];
  const laidHead: IHumanHead = layHumanHead(
    joints,
    measures,
    head,
    trunk.neck,
    headNotes,
    prepareHumanHeadForm(features),
  );
  return {
    features: features?.reportTo,
    featureNotes: Object.freeze(featureNotes),
    sectionNotes,
    sectionStarts,
    trunk,
    trunkNotes,
    head: laidHead,
    headNotes,
  };
}
