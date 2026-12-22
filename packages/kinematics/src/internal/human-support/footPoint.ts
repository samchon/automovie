import type { IBearing } from "./IBearing";

/** Read the point of the sole that a foot's bearing names. */
export function footPoint({ site }: Pick<IBearing, "site">): "sole" | "heel" | "ball" | "toe" {
  return site.replace(/(Left|Right)$/, "") as "sole" | "heel" | "ball" | "toe";
}
