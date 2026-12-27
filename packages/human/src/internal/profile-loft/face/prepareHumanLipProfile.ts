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
  const mouth = features.draw("lips", undefined, head, anatomical, (part: IHumanMouth): boolean => {
    if (part.half !== identity.face.mouth.width / 2 || part.middle(0) !== head.stomion)
      return false;
    // The jaw and teeth use the same sagittal landmarks as the red.
    // Moving any one of them would detach the drawing from those anchors.
    const [height, depth] = part.contact(0);
    if (height !== head.stomion || depth !== head.landmarks.stomion[2]) return false;
    for (const lip of ["upper", "lower"] as const) {
      const [up, ahead] = part.border(0, lip);
      const site = lip === "upper" ? head.landmarks.labraleSuperius : head.landmarks.labraleInferius;
      if (up !== site[1] || ahead !== site[2]) return false;
    }
    return part.breadth > part.lap && part.lap > part.under && part.under > 0 &&
      part.slit.cut > 0 && part.slit.open.to > part.slit.open.from &&
      [0.25, 0.5, 0.75, 1].every((side) => part.contact(side)[0] === part.middle(side));
  });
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
