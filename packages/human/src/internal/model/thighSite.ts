import type { IAutoMovieCompilerModel } from "@automovie/interface";

type Thigh = `${"hip" | "thighInner" | "thighOuter" | "thighFront"}${"Left" | "Right"}`;

/** Hip and thigh contacts share the proximal leg surface. */
export function thighSite(site: IAutoMovieCompilerModel.IHumanoidSite["site"]): site is Thigh {
  return /^(hip|thighInner|thighOuter|thighFront)(Left|Right)$/.test(site);
}
