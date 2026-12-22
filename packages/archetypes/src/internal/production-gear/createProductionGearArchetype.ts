import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { PRODUCTION_UNITS } from "./PRODUCTION_UNITS";
import { declareBoomPole } from "./declareBoomPole";
import { declareClapperboard } from "./declareClapperboard";
import { declareTripodCameraRig } from "./declareTripodCameraRig";

type Dimension = AutoMovieArchetypeProductionGear.Dimension;

/** A clapperboard, a boom pole or an operator's tripod camera rig. */
export function createProductionGearArchetype(
  params: AutoMovieArchetypeProductionGear.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProductionGear.Affordance,
  Dimension
> {
  const draw = authoredKindDraw<
    Dimension,
    AutoMovieArchetypeProductionGear.Kind
  >(
    "productionGear",
    PRODUCTION_UNITS,
    {
      clapperboard: [
        "width",
        "height",
        "thickness",
        "stickHeight",
        "clapTravel",
        "mass",
      ],
      boomPole: [
        "diameter",
        "outerLength",
        "innerDiameter",
        "innerLength",
        "extension",
        "micDiameter",
        "micLength",
        "mass",
      ],
      tripodCameraRig: [
        "headHeight",
        "spread",
        "legDiameter",
        "columnDiameter",
        "cameraWidth",
        "cameraHeight",
        "cameraDepth",
        "lensDiameter",
        "lensLength",
        "handleLength",
        "panTravel",
        "tiltDown",
        "tiltUp",
        "focusTravel",
        "mass",
      ],
    },
    params.kind,
    params,
    seed,
    [
      {
        terms: { width: 1, stickHeight: -5 },
        minimum: 0,
        reason: "The clap stick is a long bar.",
      },
      {
        terms: { diameter: 0.9, innerDiameter: -1 },
        minimum: 0,
        reason: "The inner tube runs inside the outer one.",
      },
      {
        terms: { innerLength: 1, micDiameter: -1, extension: -1 },
        minimum: 0,
        reason: "The drawn-out inner tube stays in the outer one.",
      },
      {
        terms: { outerLength: 1, innerLength: -1 },
        minimum: 0,
        reason: "The inner tube is no longer than the outer one.",
      },
      {
        terms: { cameraHeight: 1, lensDiameter: -1 },
        minimum: 0,
        reason: "The lens is no taller than the camera.",
      },
      {
        terms: { cameraWidth: 1, lensDiameter: -1 },
        minimum: 0,
        reason: "The lens is no wider than the camera.",
      },
      {
        terms: { tiltDown: -1 },
        minimum: -60,
        reason: "The plate tipped forward stays clear of the pan base.",
      },
      {
        terms: { tiltUp: -1 },
        minimum: -60,
        reason: "The plate tipped back stays clear of the pan base.",
      },
    ],
  );
  if (params.kind === "clapperboard") return declareClapperboard(params, draw);
  if (params.kind === "boomPole") return declareBoomPole(params, draw);
  return declareTripodCameraRig(params, draw);
}
