import type { IAutoMovieViewConic, IAutoMovieViewSectionField } from "@automovie/interface";
import { AutoMovieEngineViewSectionReading } from "../../../geometry/AutoMovieEngineViewSectionReading";

import { failure } from "./failure";

export function readRay(
  prepared: IAutoMovieViewSectionField.IPrepared,
  ray: IAutoMovieViewConic.IRay,
): IAutoMovieViewSectionField.IRead {
  const fault: string | null =
    AutoMovieEngineViewSectionReading.validate(prepared);
  return fault === null
    ? AutoMovieEngineViewSectionReading.evaluate(prepared, ray)
    : failure(fault);
}
