import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { equalHumanNativeSourceCaps } from "../native-source-authority/equalHumanNativeSourceCaps";

/** The same closing tips at both ends: equal cap fields, or both ends open. */
export function equalHumanNativeFamilyTips(
  a: IAutoMovieHumanConicLoft.IFamily["tips"],
  b: IAutoMovieHumanConicLoft.IFamily["tips"],
): boolean {
  return equalHumanNativeSourceCaps(a?.[0], b?.[0]) &&
    equalHumanNativeSourceCaps(a?.[1], b?.[1]);
}
