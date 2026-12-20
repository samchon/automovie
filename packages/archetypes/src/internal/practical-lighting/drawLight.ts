import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeLight } from "../../models/props/household/AutoMovieArchetypeLight";
import { LIGHT_BANDS } from "./LIGHT_BANDS";
import { LIGHT_UNITS } from "./LIGHT_UNITS";

const positiveMetres: IAutoMovieModelLimit<AutoMovieArchetypeLight.Dimension> = {
  required: true,
  unit: "m",
  minimum: 0,
  maximum: null,
  open: "minimum",
  source: "Measured linear dimension of the practical light.",
};

const positiveMass: IAutoMovieModelLimit<AutoMovieArchetypeLight.Dimension> = {
  required: true,
  unit: "kg",
  minimum: 0,
  maximum: null,
  open: "minimum",
  source: "Measured total mass of the practical light.",
};

/** The dimensions and required authored limits of a practical light. */
export function drawLight(
  kind: AutoMovieArchetypeLight.Kind,
  params: Readonly<Partial<Record<AutoMovieArchetypeLight.Dimension, number>>>,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeLight.Dimension> {
  return {
    family: "light",
    units: LIGHT_UNITS,
    seed,
    fixed: params,
    constraints:
      kind === "lantern"
        ? [
            {
              terms: { overall: 1, fount: -1, height: -1 },
              minimum: 0,
              reason: "The fount and globe fit within the overall lantern height.",
            },
            {
              terms: { bail: 1, fount: -1, wire: -0.5 },
              minimum: 0,
              reason: "The raised bail clears the fount rim.",
            },
          ]
        : [],
    choices: {
      kind: {
        value: kind,
        options: {
          candle: {
            bands: LIGHT_BANDS.candle,
            limits: {
              length: positiveMetres,
              diameter: positiveMetres,
              mass: positiveMass,
            },
          },
          fireTorch: {
            bands: LIGHT_BANDS.fireTorch,
            limits: {
              length: positiveMetres,
              diameter: positiveMetres,
              headDiameter: {
                required: true,
                unit: "m",
                minimum: 0,
                maximum: "length",
                open: "both",
                source: "The burning head leaves a positive gripped shaft length.",
              },
              mass: positiveMass,
            },
          },
          pendant: {
            bands: LIGHT_BANDS.pendant,
            limits: {
              mass: positiveMass,
            },
          },
          tableLamp: {
            bands: LIGHT_BANDS.tableLamp,
            limits: {
              mass: positiveMass,
            },
          },
          floorLamp: {
            bands: LIGHT_BANDS.floorLamp,
          },
          lantern: {
            bands: LIGHT_BANDS.lantern,
            limits: {
              fount: {
                required: true,
                unit: "m",
                minimum: 0,
                maximum: "overall",
                open: "both",
                source: "Fount height fits beneath the lantern globe and cap.",
              },
              wire: {
                required: true,
                unit: "m",
                minimum: 0,
                maximum: "bail",
                open: "both",
                source: "Bail wire diameter fits within the raised bail height.",
              },
            },
          },
        },
      },
    },
  };
}
