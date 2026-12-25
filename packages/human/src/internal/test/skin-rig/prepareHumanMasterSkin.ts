import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanTestPerson } from "../people/IHumanTestPerson";
import { prepareHumanMasterSurface } from "./prepareHumanMasterSurface";

/** The finished skin that the package delivers for one person. It takes minutes. */
export function prepareHumanMasterSkin(
  person: Pick<IHumanTestPerson, "params">,
): IAutoMovieHumanPreparedSkin {
  return AutoMovieHumanPreparedSkin.prepare(prepareHumanMasterSurface(person));
}
