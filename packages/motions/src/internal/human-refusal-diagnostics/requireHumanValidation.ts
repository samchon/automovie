import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanMotionRefusals } from "./HumanMotionRefusals";

/** Compose a validated result without dropping its independent findings. */
export function requireHumanValidation<T>(
  checked: IAutoMovieResult<T, IAutoMovieMotionError, unknown>,
  axis?: string,
  requiredSubject?: string,
): NonNullable<T> {
  if (checked.success) {
    if (checked.value === null || checked.value === undefined)
      throw new Error("An admitted human measurement must provide its value.");
    return checked.value;
  }
  const multiple: boolean = checked.errors.length > 1;
  throw new HumanMotionRefusals(checked.errors.map((error) => ({
    refusal: new AutoMovieMotionHumanRefusal({
      ...error,
      structural: error.path === requiredSubject,
      axis: axis === undefined ? error.axis : multiple ? `${axis}.${error.path}` : axis,
    }),
    time: error.location?.filmTime,
    point: error.location?.point,
  })));
}
