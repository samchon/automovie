import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import { bodyPart } from "./bodyPart";
import type { IPartnerHold } from "./IPartnerHold";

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
