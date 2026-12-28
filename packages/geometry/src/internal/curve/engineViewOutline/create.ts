import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieGeometryError,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryConstructionRelativeTolerance } from "../../../geometry/construction/AutoMovieGeometryConstructionRelativeTolerance";
import { AutoMovieGeometryNaturalSpline } from "../../../geometry/curve/AutoMovieGeometryNaturalSpline";
import { AutoMovieGeometryLoftContract } from "../../../geometry/loft/AutoMovieGeometryLoftContract";
import type { IAutoMovieViewHermite } from "../../../geometry/loft/IAutoMovieViewHermite";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { create as createViewHermite } from "../engineViewHermite/create";
import { at as atViewParameter } from "../engineViewParameter/at";
import { contains as containsViewParameter } from "../engineViewParameter/contains";
import { prepare as prepareViewParameter } from "../engineViewParameter/prepare";
import { readViewOutlineError } from "./readViewOutlineError";

/**
 * Prepare an outline from copied knots with authored derivatives.
 *
 * A refused premise or unrepresentable interpolation returns its diagnostic.
 */
export function create(
  outline: IAutoMovieViewPart.IOutline,
  ends: Readonly<IAutoMovieViewOutline.IEnds> = {},
): IAutoMovieViewOutline.IResult {
  const warnings: IAutoMovieViewOutline.IError[] = [];
  const count: number = outline.knots.length;
  const knots: IAutoMovieViewPart.IKnot[] = new Array(count);
  const xs: number[] = new Array<number>(count);
  const ys: number[] = new Array<number>(count);
  let maxAbsValue: number = 0;
  let hasJet: boolean = false;
  for (let i: number = 0; i < count; ++i) {
    const k: IAutoMovieViewPart.IKnot = outline.knots[i]!;
    const copied: IAutoMovieViewPart.IKnot =
      k.jet === undefined ? { ...k } : { ...k, jet: { ...k.jet } };
    knots[i] = copied;
    xs[i] = copied.station;
    ys[i] = copied.value;
    const absVal: number = Math.abs(copied.value);
    if (absVal > maxAbsValue) maxAbsValue = absVal;
    if (copied.jet !== undefined) hasJet = true;
  }
  const gap: number = AutoMovieGeometryLoftContract.splineGap(xs);
  let stationsValid: boolean = count >= 2;
  for (let i: number = 1; stationsValid && i < count; ++i)
    if (!(xs[i]! > xs[i - 1]! && xs[i]! - xs[i - 1]! >= gap))
      stationsValid = false;
  if (!stationsValid)
    return refuse("outline", "$input.knots", knots,
      `knots ${knots.map((k: IAutoMovieViewPart.IKnot): string => `${k.site}@${k.station}=${k.value}`).join(", ")} are not at least two values by strictly increasing station`,
    );
  const poleErrors: IAutoMovieViewOutline.IError[] = [];
  const poleLimit: number =
    AutoMovieGeometryConstructionRelativeTolerance * maxAbsValue;
  for (const end of ["bottom", "top"] as const) {
    const tip: number | undefined = ends[end];
    if (tip === undefined) continue;
    const knot: IAutoMovieViewPart.IKnot =
      end === "bottom" ? knots[0]! : knots[count - 1]!;
    if (knot.station !== tip || Math.abs(knot.value) > poleLimit)
      poleErrors.push(readViewOutlineError(
        "pole knot", `$input.knots[${end === "bottom" ? 0 : count - 1}]`, knot,
        `its ${end} knot ${knot.site}@${knot.station}=${knot.value} is not 0 at the pole station ${tip}`,
      ));
  }
  if (
    ends.bottom !== undefined &&
    ends.top !== undefined &&
    ends.top <= ends.bottom
  )
    poleErrors.push(readViewOutlineError("pole knot", "$input.ends", ends, "the top pole does not stand above the bottom pole"));
  if (poleErrors.length !== 0)
    return { success: false, value: null, errors: poleErrors };
  const inferred: IAutoMovieConstructionOutlineParameter | undefined =
    ends.bottom !== undefined && ends.top !== undefined
      ? { type: "angle", bottom: ends.bottom, top: ends.top }
      : ends.bottom !== undefined
        ? { type: "root", end: "bottom", pole: ends.bottom }
        : ends.top !== undefined
          ? { type: "root", end: "top", pole: ends.top }
          : undefined;
  const prepared: IAutoMovieResult<
    IAutoMovieConstructionOutlineParameter | undefined,
    IAutoMovieGeometryError,
    null
  > = prepareViewParameter(outline.parameter ?? inferred);
  if (!prepared.success) return prefix(prepared);
  retainWarnings(prepared.warnings);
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
      return refuse("pole parameter", "$input.parameter", outline.parameter,
        "the explicit source parameter does not match the closing part's pole parameter",
      );
  }
  const parameters: number[] = new Array<number>(count);
  for (let i: number = 0; i < count; ++i) {
    const s: number = xs[i]!;
    // A knot outside the parameter's domain has no source parameter.
    if (!containsViewParameter(chosen, s))
      return refuse("outline", "$input.knots", knots, "source parameters do not increase through the source knots");
    const param: number = atViewParameter(chosen, s);
    if (i > 0 && !(param > parameters[i - 1]!))
      return refuse("outline", "$input.knots", knots, "source parameters do not increase through the source knots");
    parameters[i] = param;
  }
  // The slope of each interval is the operation that can overflow binary64.
  for (let i: number = 0; i + 1 < count; i++) {
    const h: number = parameters[i + 1]! - parameters[i]!;
    const rise: number = ys[i + 1]! - ys[i]!;
    if (
      AutoMovieGeometryMath.overflowsBinary64(h) ||
      AutoMovieGeometryMath.overflowsBinary64(rise) ||
      AutoMovieGeometryMath.overflowsBinary64(rise / h)
    )
      return refuse("outline", `$input.knots[${i}]`, [knots[i], knots[i + 1]],
        `source interval ${i} has unrepresentable cubic derivative coefficients`,
      );
  }
  const spline: IAutoMovieNaturalCubicSpline =
    AutoMovieGeometryNaturalSpline.create(parameters, ys);

  // Detects overflow of this code's own spline solve, not an invalid input.
  if (spline.curvatures.some(AutoMovieGeometryMath.overflowsBinary64))
    return refuse("outline", "$input.knots", knots, "source has unrepresentable natural cubic coefficients");
  const requested: boolean = outline.range !== undefined || hasJet;
  const hermite: IAutoMovieResult<IAutoMovieViewHermite.ICurve, IAutoMovieGeometryError, null> | undefined =
    requested ? createViewHermite(spline, knots, outline.range) : undefined;
  // An outline without declared jets or range has no Hermite curve to refuse.
  if (hermite !== undefined && !hermite.success) return prefix(hermite);
  retainWarnings(hermite?.warnings);
  return {
    success: true,
    ...(warnings.length === 0 ? {} : { warnings }),
    value: {
      knots,
      domain: [xs[0]!, xs[count - 1]!],
      ends: { ...ends },
      parameter: chosen,
      spline,
      ...(hermite === undefined ? {} : { hermite: hermite.value }),
    },
  };

  function refuse(
    contract: IAutoMovieViewOutline.IError["contract"],
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieViewOutline.IError> {
    return {
      success: false,
      value: null,
      errors: [readViewOutlineError(contract, path, value, reason)],
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  }

  function prefix(
    failed: IAutoMovieResult.IFailure<unknown, IAutoMovieGeometryError>,
  ): IAutoMovieResult.IFailure<null, IAutoMovieViewOutline.IError> {
    retainWarnings(failed.warnings);
    return {
      success: false,
      value: null,
      errors: failed.errors.map(outlineFinding),
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  }

  function retainWarnings(
    source: readonly IAutoMovieGeometryError[] | undefined,
  ): void {
    if (source !== undefined) warnings.push(...source.map(outlineFinding));
  }

  function outlineFinding(
    error: IAutoMovieGeometryError,
  ): IAutoMovieViewOutline.IError {
    return { ...error, contract: "outline" };
  }
}
