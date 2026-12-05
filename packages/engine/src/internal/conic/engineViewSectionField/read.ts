import type { IAutoMovieViewConic, IAutoMovieViewSectionField } from "@automovie/interface";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";
import { AutoMovieEngineViewSectionReading } from "../../../geometry/AutoMovieEngineViewSectionReading";

import { failure } from "./failure";

/** Read one polar ray and its radial 2-jet over the station. */
export function read(
  prepared: IAutoMovieViewSectionField.IPrepared,
  phi: number,
): IAutoMovieViewSectionField.IRead {
  const fault: string | null =
    AutoMovieEngineViewSectionReading.validate(prepared);
  if (fault !== null) return failure(fault);
  const ray: IAutoMovieViewConic.IRay | null = AutoMovieEngineViewConic.read(
    prepared.geometry,
    phi,
  );
  if (ray === null)
    return failure(
      "The original section has no admitted numeric ray reading.",
    );
  return AutoMovieEngineViewSectionReading.evaluate(prepared, ray);
}
