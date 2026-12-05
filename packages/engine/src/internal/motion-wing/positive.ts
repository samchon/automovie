import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";

/** Reports a quantity whose lower endpoint is open. */
export function positive(
  type: "size" | "frequency",
  axis: string,
  value: number,
): IAutoMovieEngineRefusal<"size" | "frequency"> {
  return refuseKernel(type, axis, value, "Give a positive value.");
}
