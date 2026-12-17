import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBindPartner,
} from "@automovie/interface";

import { declareHumanTargetFrame } from "../reference-frames/declareHumanTargetFrame";
import type { DRESS_PARTNER } from "./DRESS_PARTNER";
import { bindDressPartner } from "./bindDressPartner";

/** Lay the restraint on the partner's region and tie it within its slack. */
export function bindPartner(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBindPartner>,
): ReturnType<typeof DRESS_PARTNER> {
  const { link, partner }: IAutoMovieMotionHumanBindPartner = context.params;
  return bindDressPartner(context, "bindPartner", {
    to:
      link.region === undefined
        ? declareHumanTargetFrame(link.target)
        : { type: "site", entity: partner, site: link.region },
    length: link.slack,
  });
}
