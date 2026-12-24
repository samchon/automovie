import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { PRODUCTION_BUILD } from "./PRODUCTION_BUILD";
import { PRODUCTION_UNITS } from "./PRODUCTION_UNITS";
import { declareBoomPole } from "./declareBoomPole";
import { declareClapperboard } from "./declareClapperboard";
import { declareTripodCameraRig } from "./declareTripodCameraRig";

/** A clapperboard, a boom pole or an operator's tripod camera rig. */
export function createProductionGearArchetype(
  params: AutoMovieArchetypeProductionGear.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProductionGear.Affordance,
  Dimension
> {
  const build: AutoMovieArchetypeProductionGear.IBuild = {
    ...PRODUCTION_BUILD,
    ...params.build,
  };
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
        terms: { width: 1, stickHeight: -1 },
        minimum: 0,
        reason: "The clap stick is longer than it is high.",
      },
      {
        terms: { diameter: 1, innerDiameter: -1 },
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
        terms: { spread: 0.5, columnDiameter: -build.leg.pivot },
        minimum: 0,
        reason: "The feet stand further out than the legs' pivots.",
      },
    ],
  );
  if (params.kind === "clapperboard")
    return declareClapperboard(params, draw, build);
  if (params.kind === "boomPole") return declareBoomPole(params, draw, build);
  return declareTripodCameraRig(params, draw, build);
}

type Dimension = AutoMovieArchetypeProductionGear.Dimension;
