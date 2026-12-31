import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareViolinPart } from "../../internal/templates/violin/declareViolinPart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";

const VIOLIN_SOURCE = {
  type: "web" as const,
  title: "Stradivari violin nominal dimensions",
  address: "https://en.wikipedia.org/wiki/Violin",
} as const;
const LUTHIER_SOURCE = {
  type: "web" as const,
  title: "Luthier setup reference dimensions",
  address: "https://en.wikipedia.org/wiki/Violin_construction_and_mechanics",
} as const;

/** Declares a violin with its strings, neck and pegs. */
export namespace AutoMovieArchetypeViolin {
  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Violin sizes. */
  export type Size = "1/4" | "1/2" | "3/4" | "7/8" | "4/4";
  /** Affordance ids. */
  export type Affordance = "neck" | `string${number}` | `string${number}Stop${number}` | `string${number}Bow` | `string${number}Peg`;
  /** Dimensions. */
  export type Dimension =
    | "bodyLength" | "bridgeHeight" | "bridgeSpacing" | "fingerboard" | "lowerBout"
    | "mass" | "neck" | "neckThickness" | "nutSpacing" | "rib" | "scale" | "upperBout" | "waist";
  /** Units. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bodyLength: "m", bridgeHeight: "m", bridgeSpacing: "m", fingerboard: "m", lowerBout: "m",
    mass: "kg", neck: "m", neckThickness: "m", nutSpacing: "m", rib: "m", scale: "m", upperBout: "m", waist: "m",
  };
  /** Published figures of a full-size violin. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = {
    bodyLength: AutoMovieArchetypeDraw.value("m", 0.355, VIOLIN_SOURCE),
    scale: AutoMovieArchetypeDraw.value("m", 0.327, VIOLIN_SOURCE),
    neck: AutoMovieArchetypeDraw.value("m", 0.138, VIOLIN_SOURCE),
    upperBout: AutoMovieArchetypeDraw.value("m", 0.168, VIOLIN_SOURCE),
    waist: AutoMovieArchetypeDraw.value("m", 0.116, VIOLIN_SOURCE),
    lowerBout: AutoMovieArchetypeDraw.value("m", 0.206, VIOLIN_SOURCE),
    rib: AutoMovieArchetypeDraw.value("m", 0.03, LUTHIER_SOURCE),
    neckThickness: AutoMovieArchetypeDraw.value("m", 0.0195, LUTHIER_SOURCE),
    fingerboard: AutoMovieArchetypeDraw.value("m", 0.0245, LUTHIER_SOURCE),
    nutSpacing: AutoMovieArchetypeDraw.value("m", 0.0165, LUTHIER_SOURCE),
    bridgeSpacing: AutoMovieArchetypeDraw.value("m", 0.034, LUTHIER_SOURCE),
    bridgeHeight: AutoMovieArchetypeDraw.value("m", 0.033, LUTHIER_SOURCE),
  };
  /** Colored parts. */
  export type Colored = "back" | "rib" | "belly" | "board" | "bridge" | "string" | "endButton";
  /** Default colors. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    back: "#7a3b1e", rib: "#7a3b1e", belly: "#c98b44", board: "#1e1a18", bridge: "#d6b88e", string: "#c9cdd2", endButton: "#1e1a18",
  };
  /** Sound-hole proportion relative to waist width and body length. */
  export interface ISoundHole {
    /** Offset from centreline in waist widths. */
    readonly across: number;
    /** Opening width in waist widths. */
    readonly width: number;
    /** Opening height in body lengths. */
    readonly length: number;
  }

  /** Bout and waist profile of a bowed body outline. */
  export interface IOutline {
    readonly lower: number;
    readonly upper: number;
    readonly waist: readonly Readonly<{ wide: number; up: number }>[];
    readonly lowerEnd?: number;
    readonly upperEnd?: number;
  }

  /** Build parameters. */
  export interface IBuild {
    readonly stops?: number;
    readonly plate?: number;
    readonly ribs?: readonly [number, number];
    readonly outline?: Readonly<Partial<IOutline>>;
    readonly soundHole?: Readonly<Partial<ISoundHole>>;
    readonly soundHoleCorner?: number;
    readonly pegboxLean?: number;
    readonly string?: number;
    readonly neck?: Readonly<{ board: number; flare: number; length: number; projection: number }>;
    readonly pegs?: Readonly<{ along: readonly [number, number, number, number] }>;
    readonly endButton?: readonly [number, number, number];
  }
  /** Default build. */
  export const BUILD = {
    stops: 24,
    plate: 0.105,
    ribs: [0.97, 0.94],
    outline: {
      lower: 0.24,
      upper: 0.21,
      waist: [
        { wide: 0.55, up: 0.46 },
        { wide: 0.5, up: 0.53 },
        { wide: 0.54, up: 0.61 },
      ],
      lowerEnd: 45,
      upperEnd: 35,
    },
    soundHole: { across: 0.32, width: 0.04, length: 0.21 },
    soundHoleCorner: 0.45,
    pegboxLean: 0.2,
    string: 0.07,
    neck: { board: 0.29, flare: 1.755, length: 0.826, projection: 0.818 },
    pegs: { along: [0.27, 0.8, 0.48, 0.07] },
    endButton: [0.2, 0.03, 0.02],
  } as const satisfies Readonly<IBuild>;
  /** Choices. */
  export const CHOICES = { size: ["1/4", "1/2", "3/4", "7/8", "4/4"] as const } as const;
  /** Reference measurements. */
  export const REFERENCE = { scroll: 0.09, mass: 0.45 } as const;
  /** Part parameters. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "scroll", PartMeasure>>> {
    readonly size?: Size;
    readonly handed?: "right" | "left";
    readonly build?: Readonly<Partial<IBuild>>;
    readonly kg?: number;
  }

  /** A violin as a composable part. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareViolinPart(params);
  }
}
