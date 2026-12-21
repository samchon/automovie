import { AutoMovieArchetypeHorse, AutoMovieArchetypeOx } from "@automovie/archetypes";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";

const HORSE_BASE = {
  body: AutoMovieArchetypeHorse.BODY,
  withersHeight: 1.72,
  girth: 2.04,
  mass: 640,
  saddleBehind: 0.45,
  tempo: 0,
} as const;

const HORSE_SADDLE = {
  tack: "saddle",
  leadGrip: 0.3,
  reinGrip: 0.2,
  reinWidth: 0.015875,
  seatSize: 0.4318,
  saddleMass: 5.4,
  stirrupWidth: 0.12,
  stirrupDrop: 0.675,
  swing: 35,
  segments: 6,
  letOut: 0.1,
  takeUp: 0.1,
  maneGrip: 0.03,
  maneRun: 0.2,
} as const;

const HORSE_HARNESS = {
  tack: "harness",
  breechingDrop: 0.0762,
  strap: 0.012,
  segments: 6,
  pad: { width: 0.24, thickness: 0.04, length: 0.3 },
  terret: { x: 0.08, rise: 0.06 },
  ring: 0.02,
  blinker: { height: 0.08, length: 0.1, along: 0.3 },
} as const;

/** Authored synthetic horse and ox defaults shared by gallery scenes. */
export const GALLERY_ANIMALS = {
  saddledHorse(
    params?: IPlaygroundComposition.IObjectParameters,
  ): IPlaygroundComposition.IObjectParameters {
    return {
      ...HORSE_BASE,
      ...HORSE_SADDLE,
      ...params,
    } as unknown as IPlaygroundComposition.IObjectParameters;
  },
  harnessedHorse(
    params?: IPlaygroundComposition.IObjectParameters,
  ): IPlaygroundComposition.IObjectParameters {
    return {
      ...HORSE_BASE,
      ...HORSE_HARNESS,
      ...params,
    } as unknown as IPlaygroundComposition.IObjectParameters;
  },
  bareHorse(
    params?: IPlaygroundComposition.IObjectParameters,
  ): IPlaygroundComposition.IObjectParameters {
    return {
      ...HORSE_BASE,
      tack: "bare",
      ...params,
    } as unknown as IPlaygroundComposition.IObjectParameters;
  },
  ox(
    params?: IPlaygroundComposition.IObjectParameters,
  ): IPlaygroundComposition.IObjectParameters {
    return {
      ...AutoMovieArchetypeOx.REFERENCE,
      ...params,
    } as unknown as IPlaygroundComposition.IObjectParameters;
  },
} as const;

/** Reference heights in metres and hind-foot phase lags in cycles. */
export const GALLERY_GAITS = {
  equine: { type: "equine", reference: 1.6 },
  dog: { type: "walk", rows: "dog", reference: 0.55, lag: 0.15 },
  ox: { type: "walk", rows: "ox", reference: 1.2, lag: 0.22450064886615764 },
} as const satisfies Record<string, IPlaygroundComposition.Gait>;
