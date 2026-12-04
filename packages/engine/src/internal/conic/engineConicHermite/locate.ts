import type { IAutoMovieConicArc, IAutoMovieConicHermite } from "@automovie/interface";
import { AutoMovieEngineConicHermiteField } from "../../../geometry/AutoMovieEngineConicHermiteField";

import { locateReading } from "./locateReading";
import type { Located } from "./Located";

export function locate(
  patch: IAutoMovieConicHermite.IPatch,
  angle: number,
): IAutoMovieConicArc.IRay | null {
  const selected: Located | null = locateReading(patch, angle);
  return selected === null
    ? null
    : AutoMovieEngineConicHermiteField.ray(
        patch,
        selected.reading,
        selected.clock,
        selected.position,
      );
}
