import type {
  IAutoMoviePlantChain,
  IAutoMovieRetargetSiteContact,
} from "@automovie/interface";

/** The limb that carries a contact point: a leg for a sole, an arm for a hand. */
export function contactSiteChain(
  site: IAutoMovieRetargetSiteContact.Site,
): IAutoMoviePlantChain {
  const side: "left" | "right" = site.endsWith("Left") ? "left" : "right";
  return /^(palm|grip|fist)/u.test(site)
    ? {
        effector: `${side}Hand`,
        upper: `${side}UpperArm`,
        lower: `${side}LowerArm`,
      }
    : {
        effector: `${side}Foot`,
        upper: `${side}UpperLeg`,
        lower: `${side}LowerLeg`,
      };
}
