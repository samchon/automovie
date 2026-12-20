import type { IAutoMovieCompilerModel } from "@automovie/interface";

type Chest = "sternum" | "chestLeft" | "chestRight" | "solarPlexus" | "upperBack" | "yoke";

/** Only a thoracic station measured along the neck axis uses this wall. */
export function chestSite(site: IAutoMovieCompilerModel.IHumanoidSite["site"]): site is Chest {
  return site === "sternum" || site === "chestLeft" || site === "chestRight" ||
    site === "solarPlexus" || site === "upperBack" || site === "yoke";
}
