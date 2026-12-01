import {
  AutoMovieEngineIllinois,
  AutoMovieEngineViewOutline,
  AutoMovieEngineViewOutlineRead,
} from "@automovie/engine";
import type {
  IAutoMovieHumanArmBreadth,
  IAutoMovieHumanSectionSite,
  IAutoMovieHumanSectionSource,
  IAutoMovieResult,
  IAutoMovieResultFailure,
  IAutoMovieRootSearch,
  IAutoMovieViewOutline,
} from "@automovie/interface";
import { AutoMovieHumanSiteDefinition } from "./AutoMovieHumanSiteDefinition";

/**
 * The bideltoid owner in an explicitly straight, arms-down measuring frame.
 * Only the retained deltoid/biceps across family changes; GH, AP, stations,
 * poles, forearm and hand remain fixed. The proximal cap through the authored
 * humeral midpoint is the selected deltoid domain, not a measured maximum
 * station. Source critical roots are binary64 candidates, not interval proof.
 */
export namespace AutoMovieHumanArmBreadth {
  /** Read the selected source's outward support using the common scalar owner. */
  export function maximum(
    input: IAutoMovieHumanSectionSource,
    side: "left" | "right",
    domain: IAutoMovieHumanArmBreadth.Domain,
  ): IAutoMovieHumanArmBreadth.IMaximumResult {
    const quarter: 1 | 3 = side === "left" ? 3 : 1;
    const sign: 1 | -1 = side === "left" ? -1 : 1;
    const pole: IAutoMovieHumanSectionSource["pole"] = input.pole;
    const ends: IAutoMovieViewOutline.IEnds =
      pole === undefined
        ? {}
        : pole.end === "both"
          ? { bottom: pole.bottom, top: pole.top }
          : pole.end === "bottom"
            ? { bottom: pole.station }
            : { top: pole.station };
    const curveResult: IAutoMovieViewOutline.IResult =
      AutoMovieEngineViewOutline.create(
        AutoMovieHumanSiteDefinition.outline(input, quarter),
        ends,
      );
    if (!curveResult.success) return fail(curveResult.detail);
    const curve: IAutoMovieViewOutline.IOutline = curveResult.value;
    if (
      domain[0] < curve.domain[0] ||
      domain[1] > curve.domain[1] ||
      domain[1] <= domain[0]
    )
      return fail("Deltoid source domain lies outside its original curve");
    const stations: number[] = [
      domain[0],
      domain[1],
      ...curve.knots.map(
        (k: (typeof curve.knots)[number]): number => k.station,
      ),
      ...AutoMovieEngineViewOutline.criticalStations(curve),
    ].filter((s: number): boolean => s >= domain[0] && s <= domain[1]);
    // The domain's ends lead the stations, so the first reading replaces both.
    let radius: number = -Infinity;
    let station: number = domain[0];
    for (const s of stations) {
      const sample: ReturnType<typeof AutoMovieEngineViewOutlineRead.value> =
        AutoMovieEngineViewOutlineRead.value(curve, s);
      if (!sample.success)
        return fail(`Deltoid source support at ${s}: ${sample.reason}`);
      const value: number = sample.value;
      if (sign * value > radius) {
        radius = sign * value;
        station = s;
      }
    }
    return { success: true, value: { radius, station } };
  }

  /** Solve the fixed source family's public width, then verify the actual residual. */
  export function fit(
    input: IAutoMovieHumanSectionSource,
    side: "left" | "right",
    domain: IAutoMovieHumanArmBreadth.Domain,
    breadth: number,
    lateral: number,
  ): IAutoMovieResult<IAutoMovieHumanArmBreadth.IResult> {
    const target: number = breadth / 2 - lateral;
    if (target <= 0)
      return fail(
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
      const support: ReturnType<typeof maximum> = maximum(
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
      return failure ?? fail("Bideltoid fixed source family lost its support");
    }
    const lower: number | null = residual(0);
    let upper: number = 1;
    let value: number | null = residual(upper);
    for (let step: number = 0; step < 32 && value !== null && value < 0; step++)
      value = residual((upper *= 2));
    if (lower === null || value === null) return refused();
    if (lower >= 0 || value < 0)
      return fail(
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
      return fail("Bideltoid fixed source family has no positive multiplier");
    const scale: number = found.value;
    const error: number | null = residual(scale);
    if (error === null) return refused();
    if (Math.abs(error) > 1e-9)
      return fail(`Bideltoid source residual ${error} mm exceeds 1e-9`);
    return { success: true, value: { input: family(scale), scale } };
  }
}

/*
 * A refused deltoid support or fit with its reason.
 */
function fail(reason: string): IAutoMovieResultFailure {
  return { success: false, reason };
}
