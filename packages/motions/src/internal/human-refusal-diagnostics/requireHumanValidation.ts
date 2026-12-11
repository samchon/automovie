import type { IAutoMovieMotionError, IAutoMovieValidation } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanMotionRefusals } from "./HumanMotionRefusals";

/** Compose a validated result without dropping its independent findings. */
export function requireHumanValidation<T>(
  checked: IAutoMovieValidation<T, IAutoMovieMotionError>,
  axis?: string,
  requiredSubject?: string,
): T {
  if (checked.success) return checked.data;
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
