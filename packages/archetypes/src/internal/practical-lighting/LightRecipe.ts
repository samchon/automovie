import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLight } from "../../props/AutoMovieArchetypeLight";
import type { AutoMovieArchetypeStandingLamp } from "../../props/AutoMovieArchetypeStandingLamp";
import { LIGHT_BANDS } from "../../props/constants/LIGHT_BANDS";

/*
 * The recipe values AutoMovieArchetypeLight publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/* Dietz globe upper diameter in metres, converted from 2 3/8 inches. */
const GLOBE_TOP: number = (2 + 3 / 8) * AutoMovieArchetypeUnits.INCH;

/*
 * Provisionally sets a burner height of 0.09 metres, bail wire diameter
 * of 0.003 metres and globe opacity of 0.15. The blended globe leaves
 * a staged emitter visible through the glass.
 */
const LANTERN_ESTIMATES: Readonly<AutoMovieArchetypeLight.ILanternEstimates> =
  {
    fount: 0.09,
    wire: 0.003,
    globe: 0.15,
  };

/* Authored pendant cord radius, 0.003 metres. */
const CORD: number = 0.003;

/* Standing lamp base plate thickness as 0.1 times the base diameter. */
const BASE: number = 0.1;

/* Standing lamp stem radius as 0.04 times the base diameter. */
const STEM: number = 0.04;

/*
 * Shade masses in kilograms for the RINGSTA table and floor forms.
 * The respective 0.19 and 0.49 kilogram values set the shade's share
 * of the standing model's total mass.
 */
const SHADE_MASS: Readonly<
  Record<AutoMovieArchetypeStandingLamp.Kind, number>
> = {
  tableLamp: 0.19,
  floorLamp: 0.49,
};

/* Common units for the saved practical-light measurement tables. */
const UNITS: Readonly<
  Record<
    AutoMovieArchetypeLight.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  diameter: "m",
  headDiameter: "m",
  height: "m",
  shade: "m",
  cord: "m",
  overall: "m",
  stem: "m",
  base: "m",
  bail: "m",
  mass: "kg",
};

/*
 * Applicable finite measurements for candle, torch, pendant, standing forms and lantern.
 */
const BANDS: Readonly<
  Record<
    AutoMovieArchetypeLight.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeLight.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = LIGHT_BANDS;

export const LightRecipe = {
  GLOBE_TOP,
  LANTERN_ESTIMATES,
  CORD,
  BASE,
  STEM,
  SHADE_MASS,
  UNITS,
  BANDS,
} as const;
