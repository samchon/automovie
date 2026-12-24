import type { IAutoMovieCompilerModel } from "@automovie/interface";

/** The thoracic wall carries the acromion even as the arm rotates. */
export function chestSite(
  site: IAutoMovieCompilerModel.IHumanoidSite["site"],
): site is Chest {
  return site === "sternum" || site === "chestLeft" || site === "chestRight" ||
    site === "backLeft" || site === "backRight" ||
    site === "solarPlexus" || site === "upperBack" || site === "yoke" ||
    site === "shoulderLeft" || site === "shoulderRight";
}

type Chest = "sternum" | "chestLeft" | "chestRight" | "solarPlexus" | "upperBack" | "yoke" |
  "shoulderLeft" | "shoulderRight" | "backLeft" | "backRight";
