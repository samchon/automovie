import {
  AutoMovieCoreMotionChain,
  AutoMovieCoreMotionCycle,
} from "@automovie/core";

import type { IAutoMovieResult } from "@automovie/interface";

import type { IMyriapodAttempt } from "./IMyriapodAttempt";
import type { IMyriapodError } from "./IMyriapodError";
import type { IMyriapodPlan } from "./IMyriapodPlan";
import type { IMyriapodTravel } from "./IMyriapodTravel";
import type { IStrideResult } from "./IStrideResult";
import { prepareStride } from "./prepareStride";

/**
 * Stage a centipede or millipede following its head along a path.
 *
 * @throws {RangeError} Body reads refuse inadmissible head distance, coincident
 *   chord endpoints or a nonfinite twist.
 * @see {@link AutoMovieCoreMotionChain.alongCurve} for span and twist.
 * @see {@link AutoMovieCoreMotionCycle.metachronal} for gait admission.
 * @see {@link https://doi.org/10.1242/jeb.244688 | Diaz et al. on direct and retrograde centipede stepping}
 */
export function myriapodTravel(
  props: IMyriapodTravel,
): IAutoMovieResult<
  IMyriapodPlan,
  IMyriapodError,
  IMyriapodAttempt | null
> {
  const body: ReturnType<typeof AutoMovieCoreMotionChain.alongCurve> =
    AutoMovieCoreMotionChain.alongCurve({
      links: props.segments,
      path: props.path,
      head: props.head,
      twist: props.twist,
    });
  const bindings = props.segments.flatMap(({ pairs }, segment) =>
    pairs.map((pair, index) => ({
      pair,
      path: `$input.segments[${segment}].pairs[${index}]`,
    })),
  );
  const stride: IStrideResult = prepareStride(
    props.stride,
    {
      ...props.stride,
      pairs: bindings.map(
        ({ pair }): AutoMovieCoreMotionCycle.IMetachronalPair => pair,
      ),
    },
  );
  function bodyPath(
    error: IMyriapodError,
  ): IMyriapodError {
    return {
      ...error,
      path: error.path.replace(/^\$input\.links(?=\[|\.|$)/, "$input.segments"),
    };
  }
  function stridePath(
    error: IMyriapodError,
  ): IMyriapodError {
    const pair = /^\$input\.pairs\[(\d+)\]/.exec(error.path);
    const path = pair !== null
      ? (bindings[Number(pair[1])]?.path ?? "$input.segments") + error.path.slice(pair[0].length)
      : error.path === "$input.pairs"
        ? "$input.segments"
        : "$input.stride" + error.path.slice("$input".length);
    return { ...error, path };
  }
  const warnings = [
    ...(body.warnings?.map(bodyPath) ?? []),
    ...(stride.warnings?.map(stridePath) ?? []),
  ];
  const advice = warnings.length === 0 ? {} : { warnings };
  if (body.success && stride.success)
    return { success: true, value: { body: body.value, stride: stride.value }, ...advice };
  const value: IMyriapodAttempt | null =
    body.value === null && stride.value === null
      ? null
      : { body: body.value, stride: stride.value };
  return {
    success: false,
    value,
    errors: [
      ...(body.success ? [] : body.errors.map(bodyPath)),
      ...(stride.success ? [] : stride.errors.map(stridePath)),
    ],
    ...advice,
  };
}
