import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieGeometryError,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryConstructionRelativeTolerance } from "../../../geometry/construction/AutoMovieGeometryConstructionRelativeTolerance";
import { AutoMovieGeometryLoftContract } from "../../../geometry/loft/AutoMovieGeometryLoftContract";
import type { IAutoMovieViewHermite } from "../../../geometry/loft/IAutoMovieViewHermite";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { createNaturalSpline } from "../../curve-interpolation/createNaturalSpline";
import * as createModule from "../engineViewHermite/create";
import { findRangeFault } from "../engineViewHermite/findRangeFault";
import { mapStation } from "../engineViewParameter/mapStation";
import { prepare } from "../engineViewParameter/prepare";
import { readViewOutlineError } from "./readViewOutlineError";

/**
 * Prepare an outline from copied knots with authored derivatives.
 *
 * Faults of the knots, poles, parameter and range are reported together, in that
 * order. Only admitted ones are interpolated, where every overflow is reported.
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
  const stationsValid: boolean = count >= 2 && xs.every(
    (station: number, i: number): boolean =>
      i === 0 || (station > xs[i - 1]! && station - xs[i - 1]! >= gap),
  );
  const errors: IAutoMovieViewOutline.IError[] = [];
  if (!stationsValid)
    errors.push(readViewOutlineError("outline", "$input.knots", knots,
      `knots ${knots.map((k: IAutoMovieViewPart.IKnot): string => `${k.site}@${k.station}=${k.value}`).join(", ")} are not at least two values by strictly increasing station`,
    ));
  const poleLimit: number =
    AutoMovieGeometryConstructionRelativeTolerance * maxAbsValue;
  for (const end of ["bottom", "top"] as const) {
    const tip: number | undefined = ends[end];
    // Unordered knots have no terminal one.
    if (tip === undefined || !stationsValid) continue;
    const knot: IAutoMovieViewPart.IKnot =
      end === "bottom" ? knots[0]! : knots[count - 1]!;
    if (knot.station !== tip || Math.abs(knot.value) > poleLimit)
      errors.push(readViewOutlineError(
        "pole knot", `$input.knots[${end === "bottom" ? 0 : count - 1}]`, knot,
        `its ${end} knot ${knot.site}@${knot.station}=${knot.value} is not 0 at the pole station ${tip}`,
      ));
  }
  const crossed: boolean =
    ends.bottom !== undefined &&
    ends.top !== undefined &&
    ends.top <= ends.bottom;
  if (crossed)
    errors.push(readViewOutlineError("pole knot", "$input.ends", ends, "the top pole does not stand above the bottom pole"));
  // Crossed poles give no parameter, so only an authored one is judged.
  const inferred: IAutoMovieConstructionOutlineParameter | undefined = crossed
    ? undefined
    : ends.bottom !== undefined && ends.top !== undefined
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
  > = prepare(outline.parameter ?? inferred);
  retainWarnings(prepared.warnings);
  if (!prepared.success) errors.push(...prepared.errors.map(outlineFinding));
  const chosen: IAutoMovieConstructionOutlineParameter | undefined =
    prepared.success ? prepared.value : undefined;
  if (prepared.success && inferred !== undefined && outline.parameter !== undefined) {
    const same: boolean =
      chosen?.type === "angle"
        ? (ends.bottom === undefined || chosen.bottom === ends.bottom) &&
          (ends.top === undefined || chosen.top === ends.top)
        : chosen?.type === "root" &&
          inferred.type === "root" &&
          chosen.end === inferred.end &&
          chosen.pole === inferred.pole;
    if (!same)
      errors.push(readViewOutlineError("pole parameter", "$input.parameter", outline.parameter,
        "the explicit source parameter does not match the closing part's pole parameter",
      ));
  }
  const range: IAutoMovieGeometryError | null = findRangeFault(outline.range);
  if (range !== null) errors.push(outlineFinding(range));
  if (errors.length !== 0) return refuseAll();
  const parameters: number[] = new Array<number>(count);
  for (let i: number = 0; i < count; ++i) {
    const s: number = xs[i]!;
    // A knot outside the parameter's domain has no source parameter.
    const param: number | null = mapStation(chosen, s);
    if (param === null || (i > 0 && param <= parameters[i - 1]!))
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
      errors.push(readViewOutlineError("outline", `$input.knots[${i}]`, [knots[i], knots[i + 1]],
        `source interval ${i} has unrepresentable cubic derivative coefficients`,
      ));
  }
  if (errors.length !== 0) return refuseAll();
  const spline: IAutoMovieNaturalCubicSpline =
    createNaturalSpline(parameters, ys, false);

  // Detects overflow of this code's own spline solve, not an invalid input.
  if (spline.curvatures.some(AutoMovieGeometryMath.overflowsBinary64))
    return refuse("outline", "$input.knots", knots, "source has unrepresentable natural cubic coefficients");
  const requested: boolean = outline.range !== undefined || hasJet;
  const hermite: IAutoMovieResult<IAutoMovieViewHermite.ICurve, IAutoMovieGeometryError, null> | undefined =
    requested ? createModule.create(spline, knots, outline.range) : undefined;
  // An outline without declared jets or range has no Hermite curve to refuse.
  retainWarnings(hermite?.warnings);
  if (hermite !== undefined && !hermite.success) {
    errors.push(...hermite.errors.map(outlineFinding));
    return refuseAll();
  }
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
    errors.push(readViewOutlineError(contract, path, value, reason));
    return refuseAll();
  }

  /** Refuse the outline with every fault found so far. */
  function refuseAll(): IAutoMovieResult.IFailure<null, IAutoMovieViewOutline.IError> {
    return {
      success: false,
      value: null,
      errors,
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
