import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareDjDeckPart } from "../../internal/templates/dj-deck/declareDjDeckPart";

/** Declares a two-platter DJ controller. */
export namespace AutoMovieArchetypeDjDeck {
  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Affordance ids. */
  export type Affordance =
    | "leftPlatter" | "rightPlatter" | "crossfader"
    | "channelFaderLeft" | "channelFaderRight"
    | "eqHighLeft" | "eqMidLeft" | "eqLowLeft"
    | "eqHighRight" | "eqMidRight" | "eqLowRight"
    | "cueLeft" | "cueRight" | "eqKnobs" | "cueButtons";

  /** Dimensions. */
  export type Dimension =
    | "width" | "depth" | "height" | "platterDiameter" | "platterHeight"
    | "faderTravel" | "knobDiameter" | "knobTravel" | "buttonSize" | "buttonTravel" | "mass";

  /** Layout fractions. */
  export interface ILayout {
    platter: Readonly<Record<"x" | "z", number>>;
    mixer: number;
    knobs: readonly [number, number, number];
    channel: number;
    crossfader: number;
  }

  /** Fader cap ratios. */
  export interface ICap { length: number; height: number; }

  /** Console build ratios. */
  export interface IBuild {
    layout: ILayout; deck: number; rim: number; fingers: number; cap: ICap;
    footHeight: number; footRadius: number; footPlace: readonly [number, number]; consoleBevel: number;
    plate: readonly [number, number]; plateCorner: number; spindleHeight: number; spindleRadius: number;
    rimHeight: number; platterMark: readonly [number, number, number]; platterMarkBehind: number;
    knobGap: number; knobHeight: number; knobSkirt: number; knobTop: number; knobShaft: number;
    knobMark: readonly [number, number, number]; knobMarkBehind: number; capGap: number; capBevel: number;
    stem: readonly [number, number]; slot: readonly [number, number]; slotCorner: number;
    faderMark: readonly [number, number, number]; cueRise: number; cueOpening: number; cueBevel: number;
  }

  /** Default build. */
  export const BUILD: Readonly<IBuild> = {
    layout: { platter: { x: 0.32, z: -0.1 }, mixer: 0.06, knobs: [-0.36, -0.24, -0.12], channel: 0.15, crossfader: 0.38 },
    deck: 0.1, rim: 1.06, fingers: 0.7, cap: { length: 0.6, height: 0.5 },
    footHeight: 0.08, footRadius: 0.02, footPlace: [0.44, 0.4], consoleBevel: 0.1,
    plate: [0.98, 0.96], plateCorner: 0.02, spindleHeight: 0.12, spindleRadius: 0.1,
    rimHeight: 0.6, platterMark: [0.02, 0.05, 0.2], platterMarkBehind: 0.36,
    knobGap: 0.06, knobHeight: 0.9, knobSkirt: 0.2, knobTop: 0.42, knobShaft: 0.2,
    knobMark: [0.08, 0.04, 0.3], knobMarkBehind: 0.24, capGap: 0.06, capBevel: 0.08,
    stem: [0.15, 0.3], slot: [0.25, 0.4], slotCorner: 0.1, faderMark: [0.8, 0.02, 0.064],
    cueRise: 1.5, cueOpening: 1.1, cueBevel: 0.4,
  };

  /** Colored parts. */
  export type Colored = "foot" | "console" | "deck" | "spindle" | "platter" | "rim" | "mark" | "knob" | "stem" | "fader" | "faderMark" | "cue";

  /** Default colors. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    foot: "#1a1c1f", console: "#2b2d31", deck: "#1f2124", spindle: "#b9bcc2",
    platter: "#181a1d", rim: "#4a4d52", mark: "#ffffff", knob: "#2f3236",
    stem: "#b9bcc2", fader: "#2f3236", faderMark: "#ffffff", cue: "#d94a2b",
  };

  /** Units. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", depth: "m", height: "m", platterDiameter: "m", platterHeight: "m",
    faderTravel: "m", knobDiameter: "m", knobTravel: "degrees", buttonSize: "m", buttonTravel: "m", mass: "kg",
  };

  /** Bands (none sampled). */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {};

  /** Reference console. */
  export const REFERENCE = {
    width: 0.66, depth: 0.33, height: 0.055, platterDiameter: 0.2, platterHeight: 0.018,
    faderTravel: 0.06, knobDiameter: 0.02, knobTravel: 135, buttonSize: 0.022, buttonTravel: 0.002, mass: 5,
  } as const satisfies Readonly<Record<Dimension, number>>;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly kg?: number;
  }

  /** A controller as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDjDeckPart(params);
  }
}
