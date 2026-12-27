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
  if (!features?.has("lips")) return anatomical();
  const mouth = features.draw("lips", undefined, head, anatomical, (
    part: IHumanMouth,
  ): boolean =>
    part.half === identity.face.mouth.width / 2 && part.middle(0) === head.stomion &&
    part.contact(0)[0] === head.stomion && part.breadth > part.lap && part.lap > 0 &&
    part.slit.cut > 0 && part.slit.open.to > part.slit.open.from &&
    [0.25, 0.5, 0.75, 1].every((side) => part.contact(side)[0] === part.middle(side)));
  // The seal also visits positions between the registration samples. The
  // height there comes from the same function as the registered curve.
  return {
    half: mouth.half,
    breadth: mouth.breadth,
    lap: mouth.lap,
    under: mouth.under,
    slit: mouth.slit,
    middle: (side) => mouth.middle(side),
    contact: (side) => [mouth.middle(side), mouth.contact(side)[1]],
    border: (side, lip) => mouth.border(side, lip),
    beside: (left, up) => mouth.beside(left, up),
  };
}
