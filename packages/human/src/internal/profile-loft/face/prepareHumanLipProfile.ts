import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import type { IHumanHead } from "./IHumanHead";
import type { IHumanMouth } from "./IHumanMouth";
import { closeHumanLips } from "./closeHumanLips";
import type { prepareHumanFeatures } from "./prepareHumanFeatures";

/** The slit, seal, jaw limits and lip borders all read one contact curve. */
export function prepareHumanLipProfile(
  head: IHumanHead,
  identity: IAutoMovieHumanHeadIdentity,
  features: ReturnType<typeof prepareHumanFeatures>,
): IHumanMouth {
  const anatomical = (): IHumanMouth => closeHumanLips(head, identity);
  return features?.draw("lips", undefined, head, anatomical, (mouth: IHumanMouth): boolean =>
    mouth.half === identity.face.mouth.width / 2 && mouth.middle(0) === head.stomion &&
    mouth.contact(0)[0] === head.stomion && mouth.breadth > mouth.lap && mouth.lap > 0 &&
    mouth.slit.cut > 0 && mouth.slit.open.to > mouth.slit.open.from) ?? anatomical();
}
