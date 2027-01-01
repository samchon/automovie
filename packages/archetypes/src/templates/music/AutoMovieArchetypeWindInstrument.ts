import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareWindInstrumentPart } from "../../internal/templates/wind-instrument/declareWindInstrumentPart";

/** Declares the wind instruments a player blows and fingers. */
export namespace AutoMovieArchetypeWindInstrument {
  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** The kind of instrument. */
  export type Kind = "flute" | "saxophone" | "trumpet";
  /** Keys of a flute and saxophone. */
  export type Key =
    | "leftKey1" | "leftKey2" | "leftKey3" | "rightKey1" | "rightKey2" | "rightKey3"
    | "rightTrillKey1" | "rightTrillKey2" | "leftThumbKey"
    | "leftPalmKey1" | "leftPalmKey2" | "leftPalmKey3"
    | "rightSideKey1" | "rightSideKey2" | "rightSideKey3"
    | "leftLittleKey1" | "leftLittleKey2" | "leftLittleKey3" | "leftLittleKey4"
    | "rightLittleKey1" | "rightLittleKey2" | "rightLittleKey3";
  /** Affordance ids. */
  export type Affordance =
    | "embouchure" | "leftKeyRow" | "rightKeyRow" | "mouthpiece" | "neckStrapRing"
    | "leftKeys" | "rightKeys" | "bell" | "leftGrip" | "rightGrip"
    | "valve1" | "valve2" | "valve3" | "tuningSlide" | Key | `${Key}Hinge`;
  /** Dimensions. */
  export type Dimension =
    | "length" | "diameter" | "keyDiameter" | "keyTravel" | "bodyLength" | "bodyDiameter"
    | "neckDiameter" | "neckLength" | "bellDiameter" | "bellLength" | "tubeDiameter"
    | "valveDiameter" | "valveHeight" | "valveSpacing" | "valveTravel" | "mass";
  /** Colored parts. */
  export type FluteColored = "tube" | "key" | "hole";
  export type SaxophoneColored = "body" | "bell" | "key" | "mouthpiece";
  export type TrumpetColored = "body" | "bell" | "mouthpiece" | "piston" | "button";
  export interface IColors {
    flute: Readonly<Record<FluteColored, string>>;
    saxophone: Readonly<Record<SaxophoneColored, string>>;
    trumpet: Readonly<Record<TrumpetColored, string>>;
  }
  /** Default colors. */
  export const COLORS: Readonly<IColors> = {
    flute: { tube: "#d0d4d9", key: "#c4c8cd", hole: "#1d1f22" },
    saxophone: { body: "#d4af37", bell: "#d4af37", key: "#c9a84c", mouthpiece: "#1d1f22" },
    trumpet: { body: "#d4af37", bell: "#d4af37", mouthpiece: "#c9cdd2", piston: "#b9bcc2", button: "#e8e0cf" },
  };
  /** Units. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", diameter: "m", keyDiameter: "m", keyTravel: "m", bodyLength: "m", bodyDiameter: "m",
    neckDiameter: "m", neckLength: "m", bellDiameter: "m", bellLength: "m", tubeDiameter: "m",
    valveDiameter: "m", valveHeight: "m", valveSpacing: "m", valveTravel: "m", mass: "kg",
  };
  /** Bands (empty). */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    flute: {}, saxophone: {}, trumpet: {},
  };
  /** Default builds per kind. */
  export const BUILD = {
    flute: {
      bore: 0.9,
      ring: { width: 1.12, length: 0.02, head: 0.18, foot: -0.33, crown: 0.48 },
      lip: { at: 0.3, width: 1.2, height: 0.15, hole: 0.4, depth: 0.03 },
      keys: {
        leftKey1: 0.13, leftKey2: 0.06, leftKey3: -0.01,
        rightKey1: -0.14, rightKey2: -0.21, rightKey3: -0.28,
        leftLittleKey1: -0.055, rightTrillKey1: -0.175, rightTrillKey2: -0.245,
        rightLittleKey1: -0.37, rightLittleKey2: -0.41, rightLittleKey3: -0.45,
      },
      thumb: { at: 0.095, width: 0.7, rod: [0.075, 0.115] },
      pad: { thickness: 0.25, depth: 0.26, rim: 0.06 },
      rods: { left: [-0.09, 0.17], right: [-0.48, -0.1] },
      posts: { over: 0.12, up: 0.3, beside: 0.36 },
    },
    saxophone: {
      bore: 0.92,
      bell: [{ along: 0.6, open: 0 }, { along: 0.85, open: 0.5 }],
      brace: { at: 0.5, width: 0.24 },
      neck: { bend: 0.3, collar: { width: 1.24, length: 0.4, over: 0.2 } },
      mouthpiece: { length: 0.5, shoulder: 0.2, width: 1.2, tip: 0.5 },
      strap: { at: 0.6, radius: 0.4, wire: 0.08 },
      keys: { leftKey1: 0.91, leftKey2: 0.84, leftKey3: 0.77, rightKey1: 0.66, rightKey2: 0.59, rightKey3: 0.52 },
    },
    trumpet: {
      bore: 0.84, bend: 2, slide: 0.6, draw: 2, rear: 0.2,
      bell: [{ along: 0.3, open: 0.02 }, { along: 0.6, open: 0.18 }, { along: 0.85, open: 0.42 }, { along: 0.96, open: 0.73 }],
      mouthpiece: { length: 5, narrows: 0.6, opens: 0.84, shank: 1.2, throat: 0.9, back: 2.2, rim: 2.3, cup: 1.4 },
      hook: { radius: 0.8, wire: 0.15, arc: 270, above: 1.4, ahead: 2 },
      valve: { bore: 0.84, cap: { width: 1.04, length: 0.1, bore: 0.4 }, piston: 0.8, stem: 0.3, button: { width: 0.9, height: 0.2 } },
    },
  } as const satisfies Readonly<Record<Kind, Readonly<Record<string, unknown>>>>;
  /** Reference sizes per kind. */
  export const REFERENCE = {
    flute: { length: 0.66, diameter: 0.019, keyDiameter: 0.017, keyTravel: 0.003, mass: 0.4 },
    saxophone: {
      bodyLength: 0.55, bodyDiameter: 0.09, neckDiameter: 0.025, neckLength: 0.15,
      bellDiameter: 0.12, bellLength: 0.25, keyDiameter: 0.03, keyTravel: 0.007, mass: 2.5,
    },
    trumpet: {
      length: 0.48, tubeDiameter: 0.012, bellDiameter: 0.123, bellLength: 0.2,
      valveDiameter: 0.02, valveHeight: 0.09, valveSpacing: 0.027, valveTravel: 0.017, mass: 1.1,
    },
  } as const satisfies Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>>;

  /** Flute build overrides. */
  export interface IFluteBuild {
    readonly bore?: number;
    readonly ring?: Readonly<Partial<{ width: number; length: number; head: number; foot: number; crown: number }>>;
    readonly lip?: Readonly<Partial<{ at: number; width: number; height: number; hole: number; depth: number }>>;
    readonly keys?: Readonly<Partial<Record<keyof typeof BUILD.flute.keys, number>>>;
    readonly thumb?: Readonly<Partial<{ at: number; width: number; rod: readonly [number, number] }>>;
    readonly pad?: Readonly<Partial<{ thickness: number; depth: number; rim: number }>>;
    readonly rods?: Readonly<Partial<{ left: readonly [number, number]; right: readonly [number, number] }>>;
    readonly posts?: Readonly<Partial<{ over: number; up: number; beside: number }>>;
  }
  /** Saxophone build overrides. */
  export interface ISaxophoneBuild {
    readonly bore?: number;
    readonly bell?: readonly Readonly<{ along: number; open: number }>[];
    readonly brace?: Readonly<Partial<{ at: number; width: number }>>;
    readonly neck?: Readonly<Partial<{ bend: number; collar: Readonly<Partial<{ width: number; length: number; over: number }>> }>>;
    readonly mouthpiece?: Readonly<Partial<{ length: number; shoulder: number; width: number; tip: number }>>;
    readonly strap?: Readonly<Partial<{ at: number; radius: number; wire: number }>>;
    readonly keys?: Readonly<Partial<Record<keyof typeof BUILD.saxophone.keys, number>>>;
  }
  /** Trumpet build overrides. */
  export interface ITrumpetBuild {
    readonly bore?: number;
    readonly bend?: number;
    readonly slide?: number;
    readonly draw?: number;
    readonly rear?: number;
    readonly bell?: readonly Readonly<{ along: number; open: number }>[];
    readonly mouthpiece?: Readonly<Partial<Record<keyof typeof BUILD.trumpet.mouthpiece, number>>>;
    readonly hook?: Readonly<Partial<Record<keyof typeof BUILD.trumpet.hook, number>>>;
    readonly valve?: Readonly<Partial<{
      bore: number;
      cap: Readonly<Partial<Record<keyof typeof BUILD.trumpet.valve.cap, number>>>;
      piston: number;
      stem: number;
      button: Readonly<Partial<Record<keyof typeof BUILD.trumpet.valve.button, number>>>;
    }>>;
  }
  /** Per-kind build parameter overrides. */
  export interface IBuild {
    readonly flute?: Readonly<IFluteBuild>;
    readonly saxophone?: Readonly<ISaxophoneBuild>;
    readonly trumpet?: Readonly<ITrumpetBuild>;
  }

  /** Choices. */
  export const CHOICES = { kind: ["flute", "saxophone", "trumpet"] as const } as const;
  /** Part parameters. */
  export type IPartParams<Own extends Kind = Kind> = {
    readonly [K in Own]: Readonly<Partial<Record<Exclude<keyof (typeof REFERENCE)[K], "mass">, PartMeasure>>> & {
      readonly kind: K;
      readonly build?: Readonly<IBuild>;
      readonly colors?: { readonly [P in Kind]?: Partial<IColors[P]> };
      readonly kg?: number;
    };
  }[Own];

  /** A flute, saxophone or trumpet as a composable part. */
  export function part(params: IPartParams = { kind: "flute" }): IAutoMoviePartAssembly {
    return declareWindInstrumentPart(params, COLORS);
  }
}
