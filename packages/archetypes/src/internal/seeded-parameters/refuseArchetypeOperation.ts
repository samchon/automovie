import type {
  IAutoMovieArchetypeError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IArchetypeErrorInput } from "./IArchetypeErrorInput";
import { createArchetypeError } from "./createArchetypeError";
import { refusedArchetypeConstruction } from "./refusedArchetypeConstruction";

/** Returns one recoverable authoring finding with its canonical input path. */
export function refuseArchetypeOperation(
  finding: IArchetypeErrorInput,
): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> {
  return refusedArchetypeConstruction([createArchetypeError(finding)]);
}
