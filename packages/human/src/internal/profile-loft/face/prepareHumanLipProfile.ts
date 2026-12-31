import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import { HUMAN_LIP_STATIONS } from "./HUMAN_LIP_STATIONS";
import type { IHumanHead } from "./IHumanHead";
import type { IHumanMouth } from "./IHumanMouth";
import { closeHumanLips } from "./closeHumanLips";
import { fitHumanLipMargin } from "./fitHumanLipMargin";
import type { prepareHumanFeatures } from "./prepareHumanFeatures";

/** The slit, seal, jaw limits and lip borders all read one contact curve. */
export function prepareHumanLipProfile(
  head: IHumanHead,
  identity: IAutoMovieHumanHeadIdentity,
  features: ReturnType<typeof prepareHumanFeatures>,
): IHumanMouth {
  let original: IHumanMouth | undefined;
  let distance: IHumanMouth["beside"] | undefined;
  const anatomical = (): IHumanMouth => {
    original ??= closeHumanLips(head, identity);
    return original;
  };
  if (!features?.has("lips")) return anatomical();
  const mouth = features.draw("lips", undefined, head, anatomical, (part, reject): boolean => {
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
    // Both slit walls must progress from the contact to the parted
    // section and still have room for the return into the vestibule.
    const { cut, open } = part.slit;
    const valid: boolean = Number.isFinite(part.breadth) && part.breadth > part.lap && part.lap > part.under && part.under > 0 &&
      Number.isFinite(cut) && cut > 0 && open.from >= 0 && open.to > open.from && open.to < 1 &&
      HUMAN_LIP_STATIONS.every((side) => {
        const behind = part.slit.behind(side);
        return behind > 0 && Number.isFinite(behind) && Number.isFinite(part.slit.front(side));
      });
    if (!valid || part === original) return valid;
    const fitted = fitHumanLipMargin(part, original, reject);
    if (fitted === false) return false;
    distance = fitted;
    return true;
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
    beside: distance ?? ((left, up) => mouth.beside(left, up)),
  };
}
