import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IPartnerHold } from "./IPartnerHold";

const LIMB_PARTS: ReadonlySet<string> = new Set(["Hand", "LowerArm", "UpperArm", "UpperLeg", "LowerLeg", "Foot"]
  .flatMap((part) => [`left${part}`, `right${part}`]));

/**
 * Publish the touch of two linked performers. It bears no share of the weight of
 * the one who touches, since the declaration gives none.
 */
export function partnerContact({ row, hold, partner, own, on, region, arrival, departure }: IPartnerHold): Reader.IContact {
  return {
    performer: row.performer, action: row.action, part: bodyPart(own.bone, hold.effector.type === "back"),
    start: arrival, end: departure, kind: hold.kind, region, counterpart: partner,
    ...hold.kind === "bear" ? { load: 0 } : {},
    support: { kind: "person", subject: partner, type: "bone", bone: on.bone },
  };
}

function bodyPart(bone: Bone, behind: boolean): Reader.IContact["part"] {
  if (LIMB_PARTS.has(bone)) return bone as Reader.IContact["part"];
  if (bone === "head" || bone === "neck") return "head";
  if (bone === "hips") return "seat";
  return behind ? "back" : "chest";
}
