import type { IAutoMovieCompilerModel } from "@automovie/interface";

/** Stations sharing the same measured head bounds and pitched jaw. */
export function headSite(
  site: IAutoMovieCompilerModel.IHumanoidSite["site"],
): site is Head {
  return site === "face" || site === "crown" || site === "headBack" || site === "forehead" ||
    /^(jaw|ear|cheek|temple)(Left|Right)$/.test(site) ||
    site === "noseBridge" || site === "nose" || site === "mouth" || site === "chin";
}

type Head = "face" | "crown" | "headBack" | "forehead" | "noseBridge" | "nose" | "mouth" | "chin" |
  `${"jaw" | "ear" | "cheek" | "temple"}${"Left" | "Right"}`;
