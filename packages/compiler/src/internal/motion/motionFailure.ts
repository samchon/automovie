import type {
  IAutoMovieResult,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { motionFinding } from "./motionFinding";

export function motionFailure(
  producer: string,
  kind: string,
  value: IAutoMovieCompilerRegistry.IRelative<string>["value"],
  expected: string,
  reason: string,
  segments: readonly (string | number)[] = [],
  detail?: motionFinding.IDetail,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<string>> {
  return {
    success: false,
    value: null,
    errors: [
      motionFinding(
        producer,
        kind,
        segments,
        value,
        expected,
        reason,
        "Provide " + expected + ".",
        detail,
      ),
    ],
  };
}
