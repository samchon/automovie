import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieResult,
  IAutoMovieViewHermite,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { overflowsBinary64 } from "../math/internal/overflowsBinary64";
import { AutoMovieEngineConstructionRelativeTolerance } from "./AutoMovieEngineConstructionRelativeTolerance";
import { AutoMovieEngineLoftContract } from "./AutoMovieEngineLoftContract";
import { AutoMovieEngineNaturalSpline } from "./AutoMovieEngineNaturalSpline";
import { AutoMovieEngineViewHermite } from "./AutoMovieEngineViewHermite";
import { AutoMovieEngineViewOutlineRead } from "./AutoMovieEngineViewOutlineRead";
import { AutoMovieEngineViewParameter } from "./AutoMovieEngineViewParameter";
import { AutoMovieEngineConstruction } from "./AutoMovieEngineConstruction";

/**
 * The scalar source shared by lofting, origin placement and inspection: a
 * default natural cubic or explicitly requested C2 quintic knot jets/range, in
 * station or a selected root-distance/angle parameter. A closing part supplies
 * its pole parameter by default and separately requires zero radial knots.
 *
 * This is the input curve, before section admission and coefficient
 * interpolation. A natural cubic can overshoot its knots; an admitted requested
 * range bounds only the scalar on its knot span. A moving world half-space and
 * equality with the final loft between layers are not asserted. A source
 * parameter endpoint may have a nonzero finite value while its station
 * derivatives diverge. Parameter derivatives remain available there; radial
 * zero belongs only to actual part closure.
 */
export namespace AutoMovieEngineViewOutline {
  /**
   * Prepare copied original knots with finite station, value and authored
   * derivatives. A refused source premise or nonrepresentable interpolation
   * returns its diagnostic.
   */
  export function create(
    outline: IAutoMovieViewPart.IOutline,
    ends: Readonly<IAutoMovieViewOutline.IEnds> = {},
  ): IAutoMovieViewOutline.IResult {
    const knots: IAutoMovieViewPart.IKnot[] = outline.knots.map(
      (k: IAutoMovieViewPart.IKnot): IAutoMovieViewPart.IKnot => ({
        ...k,
        ...(k.jet === undefined ? {} : { jet: { ...k.jet } }),
      }),
    );
    const xs: number[] = [];
    for (const knot of knots) xs.push(knot.station);
    const gap: number = AutoMovieEngineLoftContract.splineGap(xs);
    if (
      knots.length < 2 ||
      !knots.every(
        (k: IAutoMovieViewPart.IKnot, i: number): boolean =>
          i === 0 || (k.station > xs[i - 1]! && k.station - xs[i - 1]! >= gap),
      )
    )
      return {
        success: false,
        contract: "outline",
        detail: `knots ${knots.map((k: IAutoMovieViewPart.IKnot): string => `${k.site}@${k.station}=${k.value}`).join(", ")} are not at least two values by strictly increasing station`,
      };
    for (const end of ["bottom", "top"] as const) {
      const tip: number | undefined = ends[end];
      if (tip === undefined) continue;
      const knot: IAutoMovieViewPart.IKnot =
        end === "bottom" ? knots[0]! : knots[knots.length - 1]!;
      if (
        knot.station !== tip ||
        Math.abs(knot.value) >
          AutoMovieEngineConstructionRelativeTolerance *
            Math.max(
              ...knots.map((k: IAutoMovieViewPart.IKnot): number =>
                Math.abs(k.value),
              ),
            )
      )
        return {
          success: false,
          contract: "pole knot",
          detail: `its ${end} knot ${knot.site}@${knot.station}=${knot.value} is not 0 at the pole station ${tip}`,
        };
    }
    if (
      ends.bottom !== undefined &&
      ends.top !== undefined &&
      ends.top <= ends.bottom
    )
      return {
        success: false,
        contract: "pole knot",
        detail: "the top pole does not stand above the bottom pole",
      };
    const inferred: IAutoMovieConstructionOutlineParameter | undefined =
      ends.bottom !== undefined && ends.top !== undefined
        ? { type: "angle", bottom: ends.bottom, top: ends.top }
        : ends.bottom !== undefined
          ? { type: "root", end: "bottom", pole: ends.bottom }
          : ends.top !== undefined
            ? { type: "root", end: "top", pole: ends.top }
            : undefined;
    const prepared: IAutoMovieResult<
      IAutoMovieConstructionOutlineParameter | undefined
    > = AutoMovieEngineViewParameter.prepare(outline.parameter ?? inferred);
    if (!prepared.success)
      return { success: false, contract: "outline", detail: prepared.reason };
    const chosen: IAutoMovieConstructionOutlineParameter | undefined =
      prepared.value;
    if (inferred !== undefined && outline.parameter !== undefined) {
      const same: boolean =
        chosen?.type === "angle"
          ? (ends.bottom === undefined || chosen.bottom === ends.bottom) &&
            (ends.top === undefined || chosen.top === ends.top)
          : chosen?.type === "root" &&
            inferred.type === "root" &&
            chosen.end === inferred.end &&
            chosen.pole === inferred.pole;
      if (!same)
        return {
          success: false,
          contract: "pole parameter",
          detail:
            "the explicit source parameter does not match the closing part's pole parameter",
        };
    }
    // A knot outside the parameter's domain has no source parameter.
    if (
      !xs.every((s: number): boolean =>
        AutoMovieEngineViewParameter.contains(chosen, s),
      )
    )
      return {
        success: false,
        contract: "outline",
        detail: "source parameters do not increase through the source knots",
      };
    const parameters: number[] = xs.map((s: number): number =>
      AutoMovieEngineViewParameter.at(chosen, s),
    );
    if (
      !parameters.every(
        (s: number, i: number): boolean => i === 0 || s > parameters[i - 1]!,
      )
    )
      return {
        success: false,
        contract: "outline",
        detail: "source parameters do not increase through the source knots",
      };
    // The slope of each interval is the operation that can overflow binary64.
    for (let i: number = 0; i + 1 < parameters.length; i++) {
      const h: number = parameters[i + 1]! - parameters[i]!;
      const rise: number = knots[i + 1]!.value - knots[i]!.value;
      if (
        overflowsBinary64(h) ||
        overflowsBinary64(rise) ||
        overflowsBinary64(rise / h)
      )
        return {
          success: false,
          contract: "outline",
          detail: `source interval ${i} has unrepresentable cubic derivative coefficients`,
        };
    }
    const spline: IAutoMovieNaturalCubicSpline =
      AutoMovieEngineNaturalSpline.create(
        parameters,
        knots.map((k: IAutoMovieViewPart.IKnot): number => k.value),
      );

    // Detects overflow of this code's own spline solve, not an invalid input.
    if (spline.curvatures.some(overflowsBinary64))
      return {
        success: false,
        contract: "outline",
        detail: "source has unrepresentable natural cubic coefficients",
      };
    const requested: boolean =
      outline.range !== undefined ||
      knots.some((k: IAutoMovieViewPart.IKnot): boolean => k.jet !== undefined);
    const hermite: IAutoMovieResult<IAutoMovieViewHermite.ICurve> | undefined =
      requested
        ? AutoMovieEngineViewHermite.create(spline, knots, outline.range)
        : undefined;
    // An outline without declared jets or range has no Hermite curve to refuse.
    if (hermite !== undefined && !hermite.success)
      return { success: false, contract: "outline", detail: hermite.reason };
    return {
      success: true,
      value: {
        knots,
        domain: [xs[0]!, xs[xs.length - 1]!],
        ends: { ...ends },
        parameter: chosen,
        spline,
        ...(hermite === undefined ? {} : { hermite: hermite.value }),
      },
    };
  }

  /**
   * Isolated interior zero-slope stations of source spans, alongside every
   * named knot. Constant spans have no isolated roots. Natural cubic derivative
   * quadratics and requested quintic derivative quartics have separate
   * bounded-degree solvers; source parameters are inverted analytically, never
   * inferred from sections.
   */
  export function criticalStations(
    outline: IAutoMovieViewOutline.IOutline,
  ): number[] {
    if (outline.hermite !== undefined)
      return AutoMovieEngineViewHermite.critical(outline.hermite).map(
        (x: number): number =>
          AutoMovieEngineViewParameter.station(outline.parameter, x),
      );
    const { xs, ys, curvatures } = outline.spline;
    const stations: number[] = [];
    for (let i: number = 0; i + 1 < xs.length; i++) {
      const h: number = xs[i + 1]! - xs[i]!;
      const raw: [number, number, number] = [
        (h * (curvatures[i + 1]! - curvatures[i]!)) / 2,
        h * curvatures[i]!,
        (ys[i + 1]! - ys[i]!) / h -
          (h * (2 * curvatures[i]! + curvatures[i + 1]!)) / 6,
      ];
      const scale: number = Math.max(...raw.map(Math.abs));
      if (scale === 0) continue;
      const [a, b, c]: number[] = raw.map((x: number): number => x / scale);
      const roots: number[] = [];
      if (a === 0) {
        if (b !== 0) roots.push(-c! / b!);
      } else {
        const discriminant: number = b! * b! - 4 * a! * c!;
        if (discriminant < 0) continue;
        const q: number =
          -(b! + (b! < 0 ? -1 : 1) * Math.sqrt(discriminant)) / 2;
        if (q === 0) roots.push(-b! / (2 * a!));
        else roots.push(q / a!, c! / q);
      }
      for (const root of roots)
        if (root > 0 && root < 1) {
          const x: number = xs[i]! + root * h;
          const s: number = AutoMovieEngineViewParameter.station(
            outline.parameter,
            x,
          );
          stations.push(s);
        }
    }
    return [...new Set(stations)].sort((a: number, b: number): number => a - b);
  }

  /**
   * Candidate support stations of slope_s+valueScale_source(s) on a closed
   * source subdomain.
   */
  export function supportStations(
    outline: IAutoMovieViewOutline.IOutline,
    slope: number,
    valueScale: number,
    domain: readonly [number, number],
  ): IAutoMovieResult<number[]> {
    if (
      domain.length !== 2 ||
      domain[0] >= domain[1] ||
      domain[0] < outline.domain[0] ||
      domain[1] > outline.domain[1]
    )
      return {
        success: false,
        reason:
          "affine source support needs coefficients and an increasing closed domain within its source knots",
      };
    const { xs, ys, curvatures }: IAutoMovieViewOutline.IOutline["spline"] =
      outline.spline;
    const result: number[] = [
      domain[0],
      ...outline.knots
        .map(
          (k: IAutoMovieViewOutline.IOutline["knots"][number]): number =>
            k.station,
        )
        .filter((s: number): boolean => s > domain[0] && s < domain[1]),
      domain[1],
    ];
    const start: number = AutoMovieEngineViewParameter.at(
      outline.parameter,
      domain[0],
    );
    const end: number = AutoMovieEngineViewParameter.at(
      outline.parameter,
      domain[1],
    );
    for (let i: number = 0; i + 1 < xs.length; i++) {
      const x0: number = xs[i]!;
      const h: number = xs[i + 1]! - x0;
      if (x0 >= end || xs[i + 1]! <= start) continue;
      const interval: [number, number] = [
        Math.max(0, (start - x0) / h),
        Math.min(1, (end - x0) / h),
      ];
      const c: readonly number[] | undefined = outline.hermite?.coefficients[i];
      const polynomial: number[] =
        c === undefined
          ? [
              (ys[i + 1]! - ys[i]!) / h -
                (h * (2 * curvatures[i]! + curvatures[i + 1]!)) / 6,
              h * curvatures[i]!,
              (h * (curvatures[i + 1]! - curvatures[i]!)) / 2,
            ].map((value: number): number => valueScale * value)
          : c.map(
              (value: number, k: number): number =>
                (valueScale * (k + 1) * value) / h,
            );
      const p: IAutoMovieViewOutline.IOutline["parameter"] = outline.parameter;
      if (p === undefined) polynomial[0] = polynomial[0]! + slope;
      else if (p.type === "root") {
        const factor: number = (p.end === "bottom" ? 2 : -2) * slope;
        polynomial[0] = polynomial[0]! + factor * x0;
        polynomial[1] = polynomial[1]! + factor * h;
      }
      let roots: number[];
      if (p?.type === "angle") {
        const found: IAutoMovieResult<number[]> = AutoMovieEngineConstruction.rootsViewSinPolynomial(
          polynomial,
          x0,
          h,
          (slope * (p.top - p.bottom)) / 2,
          interval,
        );
        if (!found.success)
          return {
            success: false,
            reason: `affine source support interval ${i}: ${found.reason}`,
          };
        roots = found.value;
      } else
        roots = AutoMovieEngineConstruction.rootsViewPolynomial(polynomial).filter(
          (t: number): boolean => t > interval[0] && t < interval[1],
        );
      for (const t of roots) {
        const station: number = AutoMovieEngineViewParameter.station(
          p,
          x0 + h * t,
        );
        if (station > domain[0] && station < domain[1]) result.push(station);
      }
    }
    return {
      success: true,
      value: [...new Set(result)].sort((a: number, b: number): number => a - b),
    };
  }

  /**
   * Candidate stations for squared distance from the original scalar graph to a
   * fixed point in the same orthonormal chart and length units.
   */
  export function distanceStations(
    outline: IAutoMovieViewOutline.IOutline,
    targetStation: number,
    targetValue: number,
    domain: readonly [number, number],
  ): IAutoMovieResult<number[]> {
    if (
      domain.length !== 2 ||
      domain[0] > domain[1] ||
      domain[0] < outline.domain[0] ||
      domain[1] > outline.domain[1]
    )
      return {
        success: false,
        reason:
          "source graph distance needs a target and closed domain within its source knots",
      };
    if (outline.parameter?.type === "angle")
      return {
        success: false,
        reason:
          "source graph distance supports only station/root parameters in a fixed orthonormal chart, not angle, moving-frame or general three-dimensional curves",
      };
    if (domain[0] === domain[1]) return { success: true, value: [domain[0]] };
    const { xs, ys, curvatures }: IAutoMovieViewOutline.IOutline["spline"] =
      outline.spline;
    const result: number[] = [
      domain[0],
      ...outline.knots
        .map(
          (k: IAutoMovieViewOutline.IOutline["knots"][number]): number =>
            k.station,
        )
        .filter((s: number): boolean => s > domain[0] && s < domain[1]),
      domain[1],
    ];
    const start: number = AutoMovieEngineViewParameter.at(
      outline.parameter,
      domain[0],
    );
    const end: number = AutoMovieEngineViewParameter.at(
      outline.parameter,
      domain[1],
    );
    for (let i: number = 0; i + 1 < xs.length; i++) {
      const x0: number = xs[i]!;
      const h: number = xs[i + 1]! - x0;
      if (x0 >= end || xs[i + 1]! <= start) continue;
      const p: IAutoMovieViewOutline.IOutline["parameter"] = outline.parameter;
      const sign: number = p?.type === "root" && p.end === "top" ? -1 : 1;
      const station: number[] =
        p === undefined
          ? [x0 - targetStation, h]
          : [
              p.pole + sign * x0 * x0 - targetStation,
              sign * 2 * x0 * h,
              sign * h * h,
            ];
      const ordinate: number[] = [
        ys[i]! - targetValue,
        ...(outline.hermite?.coefficients[i] ?? [
          h *
            ((ys[i + 1]! - ys[i]!) / h -
              (h * (2 * curvatures[i]! + curvatures[i + 1]!)) / 6),
          (h * h * curvatures[i]!) / 2,
          (h * h * (curvatures[i + 1]! - curvatures[i]!)) / 6,
        ]),
      ];

      // A common positive scale preserves distance stationarity while avoiding
      // overflow when the two coordinate polynomials are multiplied.
      const scale: number = Math.max(
        ...station.map(Math.abs),
        ...ordinate.map(Math.abs),
      );
      if (scale <= 0)
        return {
          success: false,
          reason: `source graph distance interval ${i} has no representable displacement scale`,
        };
      const rows: number[][] = [station, ordinate].map(
        (row: number[]): number[] => row.map((v: number): number => v / scale),
      );
      if (
        rows.some((row: number[], k: number): boolean =>
          row.some(
            (v: number, j: number): boolean =>
              v === 0 && [station, ordinate][k]![j] !== 0,
          ),
        )
      )
        return {
          success: false,
          reason: `source graph distance interval ${i} loses a displacement coefficient under normalization`,
        };
      const polynomial: number[] = new Array<number>(
        2 * (Math.max(station.length, ordinate.length) - 1),
      ).fill(0);
      for (const row of rows)
        for (let a: number = 0; a < row.length; a++)
          for (let b: number = 1; b < row.length; b++) {
            const product: number = row[a]! * b * row[b]!;
            if (product === 0 && row[a] !== 0 && row[b] !== 0)
              return {
                success: false,
                reason: `source graph distance interval ${i} loses a derivative product under multiplication`,
              };
            polynomial[a + b - 1] = polynomial[a + b - 1]! + product;
          }
      const lower: number = Math.max(0, (start - x0) / h);
      const upper: number = Math.min(1, (end - x0) / h);
      for (const t of AutoMovieEngineConstruction.rootsViewPolynomial(polynomial)) {
        if (t <= lower || t >= upper) continue;
        const s: number = AutoMovieEngineViewParameter.station(p, x0 + h * t);
        if (s > domain[0] && s < domain[1]) result.push(s);
      }
    }
    return {
      success: true,
      value: [...new Set(result)].sort((a: number, b: number): number => a - b),
    };
  }

  /**
   * Value-only source reading for production callers that need no derivative or
   * reading record.
   */
  export function value(
    outline: IAutoMovieViewOutline.IOutline,
    station: number,
  ): IAutoMovieResult<number> {
    return AutoMovieEngineViewOutlineRead.value(outline, station);
  }

  /**
   * Read the original curve and analytic scalar jets; outside a closing domain
   * returns its premise failure.
   */
  export function at(
    outline: IAutoMovieViewOutline.IOutline,
    station: number,
  ): IAutoMovieResult<IAutoMovieViewOutline.IReading> {
    return AutoMovieEngineViewOutlineRead.at(outline, station);
  }

  /**
   * Convert source units without changing the interpolation coordinate or
   * scalar meaning.
   */
  export function scale(
    outline: IAutoMovieViewPart.IOutline,
    stationScale: number,
    valueScale: number,
  ): IAutoMovieViewPart.IOutline {
    if (stationScale <= 0)
      throw new Error("outline unit conversion needs a positive station scale");
    const p: IAutoMovieConstructionOutlineParameter | undefined =
      outline.parameter;
    const converted: IAutoMovieConstructionOutlineParameter | undefined =
      p === undefined
        ? undefined
        : p.type === "root"
          ? { ...p, pole: p.pole * stationScale }
          : {
              ...p,
              bottom: p.bottom * stationScale,
              top: p.top * stationScale,
            };
    const range: IAutoMovieViewPart.IOutline["range"] =
      outline.range === undefined
        ? undefined
        : valueScale >= 0
          ? {
              minimum:
                outline.range.minimum === null
                  ? null
                  : outline.range.minimum * valueScale,
              maximum:
                outline.range.maximum === null
                  ? null
                  : outline.range.maximum * valueScale,
            }
          : {
              minimum:
                outline.range.maximum === null
                  ? null
                  : outline.range.maximum * valueScale,
              maximum:
                outline.range.minimum === null
                  ? null
                  : outline.range.minimum * valueScale,
            };
    return {
      knots: outline.knots.map(
        (k: IAutoMovieViewPart.IKnot): IAutoMovieViewPart.IKnot => ({
          site: k.site,
          station: k.station * stationScale,
          value: k.value * valueScale,
          ...(k.jet === undefined
            ? {}
            : {
                jet: {
                  first: k.jet.first === null ? null : k.jet.first * valueScale,
                  second:
                    k.jet.second === null ? null : k.jet.second * valueScale,
                },
              }),
        }),
      ),
      ...(converted === undefined ? {} : { parameter: converted }),
      ...(range === undefined ? {} : { range }),
    };
  }
}
