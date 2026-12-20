import type { IAutoMovieCompilerModel } from "@automovie/interface";

type Chest = "sternum" | "chestLeft" | "chestRight" | "solarPlexus" | "upperBack" | "yoke" |
  "shoulderLeft" | "shoulderRight";

/** The thoracic wall carries the acromion even as the arm rotates. */
export function chestSite(site: IAutoMovieCompilerModel.IHumanoidSite["site"]): site is Chest {
  return site === "sternum" || site === "chestLeft" || site === "chestRight" ||
    site === "solarPlexus" || site === "upperBack" || site === "yoke" ||
    site === "shoulderLeft" || site === "shoulderRight";
}
