import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDressPartner,
} from "@automovie/interface";

import type { DRESS_PARTNER } from "./DRESS_PARTNER";
import { bindDressPartner } from "./bindDressPartner";

/** Lay the held wearable on the partner's region. */
export function dressPartner(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDressPartner>,
): ReturnType<typeof DRESS_PARTNER> {
  return bindDressPartner(context, "dressPartner");
}
