import { AutoMovieEngineIllinois } from "@automovie/engine";
import type {
  IAutoMovieHumanArmBreadth,
  IAutoMovieHumanSectionSite,
  IAutoMovieHumanSectionSource,
  IAutoMovieResult,
  IAutoMovieResultFailure,
  IAutoMovieRootSearch,
} from "@automovie/interface";

import { humanResultFailure } from "../../result/humanResultFailure";
import { humanArmBreadthMaximum } from "./humanArmBreadthMaximum";

/** Solve the fixed source family's public width, then verify the actual residual. */
export function humanArmBreadthFit(
  input: IAutoMovieHumanSectionSource,
  side: "left" | "right",
  domain: IAutoMovieHumanArmBreadth.Domain,
  breadth: number,
  lateral: number,
): IAutoMovieResult<IAutoMovieHumanArmBreadth.IResult> {
  const target: number = breadth / 2 - lateral;
  if (target <= 0)
    return humanResultFailure(
      "Bideltoid leaves no positive outward support at the independently placed GH",
    );
  function family(scale: number): IAutoMovieHumanSectionSource {
    return {
      ...input,
      sites: input.sites.map(
        (site: IAutoMovieHumanSectionSite): IAutoMovieHumanSectionSite =>
          site.site === "deltoid" || site.site === "biceps"
            ? {
                ...site,
                edges: [
                  site.edges[0],
                  site.edges[1] * scale,
                  site.edges[2],
                  site.edges[3] * scale,
                ],
              }
            : site,
      ),
    };
  }
  // A refused support has no residual; its refusal is kept for the caller.
  let failure: IAutoMovieResultFailure | null = null;
  function residual(scale: number): number | null {
    const support: ReturnType<typeof humanArmBreadthMaximum> = humanArmBreadthMaximum(
      family(scale),
      side,
      domain,
    );
    if (!support.success) {
      failure = support;
      return null;
    }
    return support.value.radius - target;
  }
  function refused(): IAutoMovieResultFailure {
    return failure ?? humanResultFailure("Bideltoid fixed source family lost its support");
  }
  const lower: number | null = residual(0);
  let upper: number = 1;
  let value: number | null = residual(upper);
  for (let step: number = 0; step < 32 && value !== null && value < 0; step++)
    value = residual((upper *= 2));
  if (lower === null || value === null) return refused();
  if (lower >= 0 || value < 0)
    return humanResultFailure(
      `Bideltoid fixed source family has no positive sign bracket: ${lower}, ${value}`,
    );
  const found: IAutoMovieRootSearch = AutoMovieEngineIllinois.search(
    residual,
    0,
    upper,
    1e-10,
    100,
  );
  if (!found.success && found.type === "evaluation") return refused();
  if (!found.success || found.value <= 0)
    return humanResultFailure("Bideltoid fixed source family has no positive multiplier");
  const scale: number = found.value;
  const error: number | null = residual(scale);
  if (error === null) return refused();
  if (Math.abs(error) > 1e-9)
    return humanResultFailure(`Bideltoid source residual ${error} mm exceeds 1e-9`);
  return { success: true, value: { input: family(scale), scale } };
}
