import type { IAutoMovieCompilerModel } from "@automovie/interface";

/** Hip and thigh contacts share the proximal leg surface. */
export function thighSite(
  site: IAutoMovieCompilerModel.IHumanoidSite["site"],
): site is Thigh {
  return /^(hip|pocketFront|thighInner|thighOuter|thighFront)(Left|Right)$/.test(
    site,
  );
}

type Thigh = `${"hip" | "pocketFront" | "thighInner" | "thighOuter" | "thighFront"}${"Left" | "Right"}`;
