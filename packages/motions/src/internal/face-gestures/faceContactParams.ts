import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHandToFace,
} from "@automovie/interface";

import type { AutoMovieMotionHumanFace } from "../../everyday/AutoMovieMotionHumanFace";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Interpret saved face contacts with their original hand and dwell defaults. */
export function faceContactParams(
  body: IAutoMovieMotionHumanBody,
  { contact, hand, hold }: AutoMovieMotionHumanFace.IHandToFace,
): IAutoMovieMotionHumanHandToFace.IParams {
  if (!("region" in contact)) {
    const drink: boolean = contact.type === "drink";
    const dwell: number = AutoMovieMotionHumanRefusal.Bound.least(
      "hold",
      hold ?? (drink ? 1.71 : 3),
      0,
      "s",
    );
    return {
      kind: contact.type,
      hold: drink ? 0 : dwell,
      strokeSeconds: drink ? dwell : 0,
      ...(contact.prop === undefined
        ? { hand: hand ?? "right" }
        : { prop: contact.prop, ...(hand === undefined ? {} : { hand }) }),
    };
  }
  const bone: AutoMovieHumanoidBone | undefined = body.surfaces.regions[contact.region]?.bone;
  if (bone !== "head" && bone !== "jaw" && bone !== "leftEye" && bone !== "rightEye")
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "region",
      value: contact.region,
      reason: `${contact.type} needs a region of the head`,
      fix: "name a region on the head, jaw or eyes",
    });
  const type: AutoMovieMotionHumanFace.IHandContact["type"] = contact.type;
  const dwell: number =
    type === "wipe"
      ? AutoMovieMotionHumanRefusal.Bound.above("hold", hold ?? 0.6, 0, "s")
      : hold ?? (type === "cover" ? 1.2 : 1);
  return {
    hand: hand ?? "right",
    strokeSeconds: type === "wipe" ? dwell : 0,
    kind: {
      type: "row",
      row: {
        region: contact.region,
        effector: type === "touch"
          ? { surface: "indexTip", shape: "point" }
          : { surface: "palm", shape: "flat" },
        kind: type === "wipe" ? "rub" : "hold",
        count: 1,
        hold: type === "wipe" ? 0 : dwell,
        tangent: "across",
        head: 0,
        at: "atFace",
      },
    },
  };
}
