import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicStandard } from "../../models/props/equipment/AutoMovieArchetypeScenicStandard";
import { SCENIC_STANDARD_UNITS } from "./SCENIC_STANDARD_UNITS";
import { declareScenicStandard } from "./declareScenicStandard";

/** Declare a carried standard of one silhouette. */
export function createScenicStandardArchetype(
  params: AutoMovieArchetypeScenicStandard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeScenicStandard.Affordance,
  AutoMovieArchetypeScenicStandard.Dimension
> {
  const { location, id, kind, sheet, ...fixed } = {
    sheet: undefined,
    ...params,
  };
  return declareScenicStandard({
    family: "scenicStandard",
    units: SCENIC_STANDARD_UNITS,
    seed,
    fixed,
    limits: {
      length: { required: true, minimum: "headEnd", maximum: null, open: "minimum", unit: "m", source: "Staff extending below the head." },
      shaftDiameter: { required: true, minimum: 0, maximum: "headSpan", open: "both", unit: "m", source: "Shaft narrower than its head." },
      headSpan: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured width of the head." },
      faceDepth: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured panel thickness." },
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Complete standard." },
    },
    // The head hangs half a staff's thickness below the staff's top.
    laws: {
      headEnd: {
        operator: "+",
        left: { dimension: "headSpan" },
        right: { operator: "*", left: 0.5, right: { dimension: "shaftDiameter" } },
      },
    },
    choices: { kind: { value: kind, options: { banner: {}, roundel: {} } } },
  }, { location, id, kind, sheet });
}
