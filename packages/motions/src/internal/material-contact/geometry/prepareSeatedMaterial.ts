import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSeated,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "./HUMAN_MATERIAL_CONTACT_NORMAL";
import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "./IHumanMaterialContactSite";
import type { IHumanPoseBones } from "../../body-kinematics/IHumanPoseBones";
import {
  prepareHumanMaterialContact,
} from "../site/prepareHumanMaterialContact";
import { prepareHumanMaterialContactBody } from "./prepareHumanMaterialContactBody";
import { prepareHumanMaterialContactPosture } from "../posture/prepareHumanMaterialContactPosture";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { ISeat as IPrepareSeatedMaterialSeat } from "./prepare-seated-material/ISeat";
import { SEATED as PREPARE_SEATED_MATERIAL_DATA_SEATED } from "../posture/prepare-seated-material-data/SEATED";
import { refusal as prepareSeatedMaterialRefusal } from "./prepare-seated-material/refusal";

/**
 * Bind an ordinary seat's actual receiving face and proximal body geometry.
 */
export function prepareSeatedMaterial(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "prop" | "offset">,
  seat: IAutoMovieMotionHumanSeated.ISeat,
): IPrepareSeatedMaterialSeat | undefined {
  if (seat.carrier === undefined || seat.point === undefined) return undefined;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(seat.carrier);
  const site: IHumanMaterialContactSite | undefined =
    prepareHumanMaterialContact(reader, seat.point)(context.offset);
  if (site === undefined) return undefined;
  const back: IHumanMaterialContactSite | undefined =
    seat.back === undefined
      ? undefined
      : prepareHumanMaterialContact(
          reader,
          seat.backrest ?? "back",
        )(context.offset);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const placed: IHumanPoseBones = preparePoseBones(
    context.body,
    PREPARE_SEATED_MATERIAL_DATA_SEATED,
  );
  const contact = site.prepareContact();
  const pelvis: ReturnType<typeof prepareHumanMaterialContactBody> =
    prepareHumanMaterialContactBody(context.body, ["hips"], contact);
  const left: ReturnType<typeof prepareHumanMaterialContactBody> =
    prepareHumanMaterialContactBody(context.body, ["leftUpperLeg"], contact);
  const right: ReturnType<typeof prepareHumanMaterialContactBody> =
    prepareHumanMaterialContactBody(context.body, ["rightUpperLeg"], contact);
  const backFit:
    | ReturnType<typeof prepareHumanMaterialContactPosture>
    | undefined =
    back === undefined
      ? undefined
      : prepareHumanMaterialContactPosture(context.body, back, [
          "spine",
          "chest",
        ]);
  const backFace: IHumanMaterialContactFace | undefined =
    back === undefined ? undefined : back.at(context.offset);
  const first: IHumanMaterialContactFace = site.at(context.offset);
  const vertical: number = AutoMovieEngineQuaternion.rotateVectorY(
    first.frame.rotation,
    HUMAN_MATERIAL_CONTACT_NORMAL,
  );
  if (vertical <= 0) throw prepareSeatedMaterialRefusal("seat", seat.point);
  return {
    support: site.support,
    vertical,
    bearing: (
      posture: IAutoMovieMotionHumanPosture,
      t: number = context.offset,
    ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined => {
      const bones: IAutoMovieResolvedBones = placed(resolve(posture).pose);
      const face: IHumanMaterialContactFace =
        t === context.offset ? first : site.at(t);
      const a: IAutoMovieMotionHumanContactWindow.IMaterial | undefined = left(
        bones,
        face.frame,
      );
      const b: IAutoMovieMotionHumanContactWindow.IMaterial | undefined = right(
        bones,
        face.frame,
      );
      if (a === undefined || b === undefined) return undefined;
      const hip: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
        pelvis(bones, face.frame);
      const candidates: IAutoMovieMotionHumanContactWindow.IMaterial[] =
        hip === undefined ? [a, b] : [a, b, hip];
      const best: IAutoMovieMotionHumanContactWindow.IMaterial =
        candidates.reduce((a, b) => (b.clearance < a.clearance ? b : a));
      const patch: IAutoMovieVector3[] = candidates.flatMap(
        (candidate): readonly IAutoMovieVector3[] =>
          candidate.clearance - best.clearance > HUMAN_FOOT_BEARING
            ? []
            : (candidate.patch ?? [candidate.point]),
      );
      return { ...best, patch };
    },
    ...(back === undefined || backFit === undefined || backFace === undefined
      ? {}
      : {
          back: {
            support: back.support,
            bearing: (
              posture: IAutoMovieMotionHumanPosture,
            ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined =>
              backFit(posture, backFace.frame),
          },
        }),
  };
}
