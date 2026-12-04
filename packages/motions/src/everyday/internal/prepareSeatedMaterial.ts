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

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FOOT_BEARING } from "../../internal/foot-support/HUMAN_FOOT_BEARING";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../internal/material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import type { IHumanMaterialContactFace } from "../../internal/material-contact/geometry/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../internal/material-contact/geometry/IHumanMaterialContactSite";
import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import {
  prepareHumanMaterialContact,
} from "../../internal/material-contact/site/prepareHumanMaterialContact";
import { prepareHumanMaterialContactBody } from "../../internal/material-contact/geometry/prepareHumanMaterialContactBody";
import { prepareHumanMaterialContactPosture } from "../../internal/material-contact/posture/prepareHumanMaterialContactPosture";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { PrepareSeatedMaterialData } from "./PrepareSeatedMaterialData";

/*
 * Bind an ordinary seat's actual receiving face and proximal body geometry.
 */
export function prepareSeatedMaterial(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "prop" | "offset">,
  seat: IAutoMovieMotionHumanSeated.ISeat,
): prepareSeatedMaterial.ISeat | undefined {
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
    PrepareSeatedMaterialData.SEATED,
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
  if (vertical <= 0) throw prepareSeatedMaterial.refusal("seat", seat.point);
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

/*
 * Finite seat fit shared by sit, shift and the release from sitting.
 */
export namespace prepareSeatedMaterial {
  /*
   * Fitted seat and optional named backrest.
   */
  export interface ISeat {
    /*
     * Named receiving seat face.
     */
    support: IAutoMovieMotionHumanContactWindow.ISupport;
    /*
     * World vertical component of the entry bearing face's normal.
     */
    vertical: number;
    /*
     * Measure both sides where they project onto the receiving seat.
     */
    bearing(
      posture: IAutoMovieMotionHumanPosture,
      t?: number,
    ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
    /*
     * The separate finite backrest when the seat declares one.
     */
    back?: ISeatBack;
  }

  /*
   * Geometric refusal shared by the ordinary seated actions.
   */
  export function refusal(
    axis: "seat" | "back",
    value: string | undefined,
    detail?: string,
  ): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis,
      value,
      reason:
        detail ??
        (axis === "seat"
          ? "both sides of the seated body need reachable material on the seat"
          : "the named backrest is outside the displayed upper back's reach"),
      fix:
        axis === "seat"
          ? "use a level seat under both sides of the body"
          : "move the backrest into reach or sit upright",
    });
  }

  /** The `back` of `ISeat`. */
  export interface ISeatBack {
    /*
     * Named receiving backrest.
     */
    support: IAutoMovieMotionHumanContactWindow.ISupport;
    /*
     * Signed upper-back clearance at the entry's backrest.
     */
    bearing(
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
  }
}
