import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import type { IHumanLimbForm } from "../limb/IHumanLimbForm";
import type { IHumanNeck } from "../limb/IHumanNeck";
import type { IHumanFace } from "./IHumanFace";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanLidOpening } from "./IHumanLidOpening";
import { layHumanHead } from "./layHumanHead";
import { layHumanOpenings } from "./layHumanOpenings";
import type { prepareHumanFeatures } from "./prepareHumanFeatures";
import { prepareHumanHeadForm } from "./prepareHumanHeadForm";

/**
 * Lay the head of one person with the openings of its eyes and its mouth, and
 * read its landmarks. Nothing is drawn yet.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param neck The person's neck, on which the head stands.
 * @param notes Takes what the head does not reach.
 * @returns `lids` holds the opening of the left eye, and in the mirror that of the right one where it differs.
 */
export function layHumanFace(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, measures: IAutoMovieHumanBodyMeasures, identity: IAutoMovieHumanHeadIdentity,
  neck: IHumanNeck, notes: IAutoMovieConstructionDiagnostic[], headForm?: IHumanLimbForm,
  features?: ReturnType<typeof prepareHumanFeatures>,
  accuracyMm?: number,
): Omit<IHumanFace, "sketches"> & { readonly head: IHumanHead; readonly lids: readonly [left: IHumanLidOpening, right?: IHumanLidOpening] } {
  const head: IHumanHead = layHumanHead(
    joints,
    measures,
    identity,
    neck,
    notes,
    prepareHumanHeadForm(features, headForm),
    undefined,
    accuracyMm,
  );
  return layHumanOpenings(head, joints, measures, identity, features, notes);
}
