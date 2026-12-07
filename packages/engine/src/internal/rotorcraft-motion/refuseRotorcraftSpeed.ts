import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";

/** Refuse a rotor whose speed limit falls below the required speed. */
export function refuseRotorcraftSpeed(
  i: number,
  limit: number,
  required: number,
): IAutoMovieEngineRefusal<"thrust"> {
  return refuseKernel(
    "thrust",
    `rotors[${i}].speed`,
    limit,
    "Raise this rotor's speed limit or reduce acceleration.",
    { minimum: required, unit: "rad/s" },
  );
}
