import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { admitHumanConicLeast } from "../admitHumanConicLeast";

/** Reads the uniform or per-arc minimum shoulder, if set. */
export function humanConicSectionLeastOf(
  layout: IAutoMovieHumanConicSection.ILayout,
  arc: number,
): number | undefined {
  const least: IAutoMovieHumanConicSection.ILeast | undefined =
    admitHumanConicLeast(layout.least);
  if (least === undefined || least.type === "uniform") return least?.shoulder;
  const own: number | undefined = least.shoulders[arc];
  if (own === undefined)
    throw new Error(
      `leastOf: the layout lists ${least.shoulders.length} least shoulders and has no arc ${arc}`,
    );
  return own;
}
