import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { declareBoomPole } from "./declareBoomPole";
import { declareClapperboard } from "./declareClapperboard";
import { declareTripodCameraRig } from "./declareTripodCameraRig";
import { PRODUCTION_UNITS } from "./PRODUCTION_UNITS";

type Dimension = AutoMovieArchetypeProductionGear.Dimension;

/** A clapperboard, a boom pole or an operator's tripod camera rig. */
export function createProductionGearArchetype(
  params: AutoMovieArchetypeProductionGear.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProductionGear.Affordance,
  Dimension
> {
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypeProductionGear.Kind>(
    "productionGear",
    PRODUCTION_UNITS,
    {
      clapperboard: ["width", "height", "thickness", "stickHeight", "mass"],
      boomPole: ["diameter", "outerLength", "innerDiameter", "innerLength", "extension", "micDiameter", "micLength", "mass"],
      tripodCameraRig: ["headHeight", "spread", "legDiameter", "columnDiameter", "cameraWidth", "cameraHeight", "cameraDepth", "lensDiameter", "lensLength", "handleLength", "mass"],
    },
    params.kind,
    params,
    seed,
    params.kind === "boomPole"
      ? [
          { terms: { diameter: 1, innerDiameter: -1 }, minimum: 0, reason: "The inner tube runs inside the outer one." },
          { terms: { innerLength: 1, micDiameter: -1, extension: -1 }, minimum: 0, reason: "The drawn-out inner tube stays in the outer one." },
          { terms: { outerLength: 1, innerLength: -1 }, minimum: 0, reason: "The inner tube is no longer than the outer one." },
        ]
      : params.kind === "tripodCameraRig"
        ? [
            { terms: { cameraHeight: 1, lensDiameter: -1 }, minimum: 0, reason: "The lens fits the camera body." },
            { terms: { cameraWidth: 1, lensDiameter: -1 }, minimum: 0, reason: "The lens fits the camera body." },
          ]
        : [],
  );
  if (params.kind === "clapperboard") return declareClapperboard(params, draw);
  if (params.kind === "boomPole") return declareBoomPole(params, draw);
  return declareTripodCameraRig(params, draw);
}
