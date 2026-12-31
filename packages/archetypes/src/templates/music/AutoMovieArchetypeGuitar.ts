import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareGuitarPart } from "../../internal/templates/guitar/declareGuitarPart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";

const D28_SOURCE = {
  type: "web" as const,
  title: "Martin D-28 acoustic guitar specification",
  address: "https://www.martinguitar.com/guitars/standard-series/D-28.html",
} as const;

/** Declares a steel-string guitar with frets, strings and tuning pegs. */
export namespace AutoMovieArchetypeGuitar {
  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sound hole spec. */
  export interface ISoundHole { wide: number; up: number; }
  /** Six strings spec. */
  export interface IStrings { span: number; gauges: readonly [number, number, number, number, number, number]; nut: number; saddle: number; }
  /** Bridge spec. */
  export interface IBridge { long: number; broad: number; high: number; }
  /** Headstock spec. */
  export interface IHeadstock { thick: number; lean: number; }
  /** Tuning pegs spec. */
  export interface IPegs { along: readonly [number, number, number]; across: number; }
  /** Body outline spec. */
  export interface IOutline {
    lower: number; upper: number;
    waist: readonly Readonly<Record<"wide" | "up", number>>[];
    lowerEnd?: number; upperEnd?: number;
  }

  /** Build parameters of a guitar. */
  export interface IBuild {
    joint: number; frets: number; outline: IOutline; upperBout: number; waist: number;
    plate: number; side: number; heel: number; soundHole: ISoundHole; board: number; fret: number;
    strings: IStrings; bridge: IBridge; headstock: IHeadstock; pegs: IPegs;
    sectionChamfer: number; heelFoot: number; heelMiddle: readonly [number, number]; heelTop: number;
    nutLength: number; headTaper: number; bridgeBevel: number; bridgeAhead: number;
    saddleSize: readonly [number, number]; strapButton: readonly [number, number];
    heelButtonUp: number; stringTail: readonly [number, number];
    postRadius: number; postRise: readonly [number, number]; gear: readonly [number, number, number];
    pegRadius: number; pegReach: readonly [number, number]; pegHead: readonly [number, number, number];
    pegHeadBevel: number; lapContact: number; lapStation: number;
  }

  /** Default dreadnought build. */
  export const BUILD: Readonly<IBuild> = {
    joint: 14, frets: 20,
    outline: {
      lower: 0.3, upper: 0.215, lowerEnd: 42, upperEnd: 15,
      waist: [{ wide: 0.508, up: 0.56 }, { wide: 0.5, up: 0.615 }, { wide: 0.504, up: 0.67 }],
    },
    upperBout: 0.736, waist: 0.7, plate: 0.024, side: 0.015, heel: 0.8,
    soundHole: { wide: 0.256, up: 0.7 }, board: 0.29, fret: 0.024,
    strings: { span: 0.857, gauges: [0.0069, 0.0091, 0.0137, 0.0183, 0.024, 0.0303], nut: 0.036, saddle: 0.125 },
    bridge: { long: 0.384, broad: 0.069, high: 0.07 }, headstock: { thick: 0.65, lean: 0.25 },
    pegs: { along: [0.2, 0.5, 0.8], across: 0.3 }, sectionChamfer: 0.4,
    heelFoot: 0.01, heelMiddle: [0.06, 0.6], heelTop: 0.2, nutLength: 0.12, headTaper: 0.15,
    bridgeBevel: 0.2, bridgeAhead: 0.15, saddleSize: [0.07, 1.3],
    strapButton: [0.15, 0.22], heelButtonUp: 0.04, stringTail: [0.3, 0.95],
    postRadius: 0.07, postRise: [0.08, 0.2], gear: [0.35, 0.14, 0.3],
    pegRadius: 0.05, pegReach: [0.3, 0.36], pegHead: [0.42, 0.15, 0.32],
    pegHeadBevel: 0.03, lapContact: 0.2, lapStation: 0.615,
  };

  /** Affordance ids. */
  export type Affordance =
    | `string${number}Peg` | "body" | "lap" | "neck" | "strapTail" | "strapHeel"
    | `fret${number}` | `string${number}Fret${number}` | `string${number}`;

  /** Dimensions. */
  export type Dimension =
    | "bodyDepth" | "bodyLength" | "bodyWidth" | "mass" | "neckThickness" | "nut" | "saddle" | "scale"
    | "guitarNeckReach" | "guitarBoardLength" | "guitarFingerboardLength"
    | "guitarFingerboardMidWidth" | "guitarFirstFret" | "guitarFretStart" | "guitarFretSpan";

  /** Units. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bodyDepth: "m", bodyLength: "m", bodyWidth: "m", mass: "kg", neckThickness: "m",
    nut: "m", saddle: "m", scale: "m", guitarNeckReach: "m", guitarBoardLength: "m",
    guitarFingerboardLength: "m", guitarFingerboardMidWidth: "m", guitarFirstFret: "m",
    guitarFretStart: "m", guitarFretSpan: "m",
  };

  /** Published figures of a Martin D-28. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = {
    scale: AutoMovieArchetypeDraw.value("m", 25.4 * AutoMovieArchetypeUnits.INCH, D28_SOURCE),
    nut: AutoMovieArchetypeDraw.value("m", 1.75 * AutoMovieArchetypeUnits.INCH, D28_SOURCE),
    saddle: AutoMovieArchetypeDraw.value("m", (2 + 5 / 32) * AutoMovieArchetypeUnits.INCH, D28_SOURCE),
  };

  /** Colored parts. */
  export type Colored = "side" | "top" | "neck" | "board" | "bone" | "metal";
  /** Default colors. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    side: "#6f3324", top: "#d9b77e", neck: "#6b3e26", board: "#2a1e17", bone: "#e8e0cf", metal: "#c9cdd2",
  };

  /** Reference measurements. */
  export const REFERENCE = {
    bodyLength: 0.508, bodyWidth: 0.396875, bodyDepth: 0.123825, mass: 1.9277675725,
    neckThickness: 0.022, head: 0.19, headWidthRatio: 1.6,
  } as const;

  /** What differs from {@link REFERENCE}, {@link BANDS} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<keyof typeof REFERENCE, "mass"> | "scale" | "nut" | "saddle", PartMeasure>>> {
    readonly handed?: "right" | "left";
    readonly build?: Readonly<Partial<IBuild>>;
    readonly kg?: number;
  }

  /** A guitar as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGuitarPart(params);
  }
}
