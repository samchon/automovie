import type { IAutoMovieCompilerRegistry, IAutoMovieModelReader } from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { UNSTATED_LOOK } from "../physical-material/UNSTATED_LOOK";

/** Report the appearance used where neither the part nor its material states it. */
export function unstatedPartLook(
  field: "color" | "roughness",
  path: readonly (string | number)[],
  names: readonly string[],
): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding> {
  return {
    ...familyFinding(
      "model.material", "unsupported", path, names[0]!,
      `Neither the material nor the part states the ${field} of ${[...new Set(names)].join(", ")}. ` +
        `Drawn with ${UNSTATED_LOOK[field]}, which is no measurement.`,
      `State the ${field} on the part.`,
    ),
    severity: "warning",
  };
}
