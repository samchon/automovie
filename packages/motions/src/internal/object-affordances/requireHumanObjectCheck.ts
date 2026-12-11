import type { IAutoMovieMotionError, IAutoMovieValidation } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanMotionRefusals } from "../human-refusal-diagnostics/HumanMotionRefusals";

/** Turn a public prop preflight into admission of a template's named input. */
export function requireHumanObjectCheck(
  checked: IAutoMovieValidation<undefined, IAutoMovieMotionError>,
  axis: string,
): void {
  if (checked.success) return;
  const multiple: boolean = checked.errors.length > 1;
  throw new HumanMotionRefusals(checked.errors.map((error) => ({
    refusal: new AutoMovieMotionHumanRefusal({
      ...error,
      structural: error.path === "prop",
      axis: multiple ? `${axis}.${error.path}` : axis,
    }),
    time: error.location?.filmTime,
    point: error.location?.point,
  })));
}
