import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicStandard } from "../../models/props/equipment/AutoMovieArchetypeScenicStandard";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { SCENIC_STANDARD_FORMS } from "./SCENIC_STANDARD_FORMS";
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
  const { location, id, kind, sheet, colors, ...fixed } = {
    sheet: undefined,
    ...params,
  };
  const form = SCENIC_STANDARD_FORMS[kind];
  return declareScenicStandard({
    family: "scenicStandard",
    units: SCENIC_STANDARD_UNITS,
    seed,
    fixed,
    limits: {
      length: { ...authoredLimit("m", "Staff extending below the head."), minimum: "headEnd" },
      shaftDiameter: { ...authoredLimit("m", "Shaft narrower than its head."), maximum: "headSpan", open: "both" },
      headSpan: authoredLimit("m", "Measured width of the head."),
      faceDepth: authoredLimit("m", "Measured panel thickness."),
      mass: authoredLimit("kg", "Complete standard."),
      ...(form.crossbar
        ? {
            crossbarDiameter: {
              ...authoredLimit("m", "Crossbar let into the staff behind the banner."),
              maximum: "shaftDiameter",
            },
          }
        : {}),
    },
    // The head hangs half a staff's thickness below the staff's top.
    laws: {
      ...(form.crossbar
        ? { crossbarDiameter: { operator: "*", left: 1, right: { dimension: "shaftDiameter" } } }
        : {}),
      headEnd: {
        operator: "+",
        left: { dimension: "headSpan" },
        right: { operator: "*", left: 0.5, right: { dimension: "shaftDiameter" } },
      },
    },
    choices: { kind: { value: kind, options: { banner: {}, roundel: {} } } },
  }, { location, id, kind, sheet, colors }, form);
}
