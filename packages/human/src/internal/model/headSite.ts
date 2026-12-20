import type { IAutoMovieCompilerModel } from "@automovie/interface";

type Head = "face" | "cheekLeft" | "cheekRight" | "forehead" | "noseBridge" | "nose" | "mouth" | "chin";

/** Stations sharing the same measured head bounds and pitched jaw. */
export function headSite(site: IAutoMovieCompilerModel.IHumanoidSite["site"]): site is Head {
  return site === "face" || site === "cheekLeft" || site === "cheekRight" || site === "forehead" ||
    site === "noseBridge" || site === "nose" || site === "mouth" || site === "chin";
}
