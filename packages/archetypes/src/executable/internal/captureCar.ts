import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { CAR_INPUTS } from "../cases/internal/CAR_INPUTS";

/** The same class and installed controls for closed and open views. */
export function captureCar(
  kind: AutoMovieArchetypeCar.Kind,
  location: IAutoMovieCompilerLocation | undefined,
) {
  return AutoMovieArchetypeCar.create(
    { kind, location, ...CAR_INPUTS[kind] },
    17,
  );
}
