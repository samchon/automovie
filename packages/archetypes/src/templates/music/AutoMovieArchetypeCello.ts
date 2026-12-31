import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCelloPart } from "../../internal/templates/cello/declareCelloPart";

/** Declares the seated cello and its bow. */
export namespace AutoMovieArchetypeCello {
  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Kind union. */
  export type Kind = "cello" | "bow";
  /** Affordance ids. */
  export type Affordance =
    | "endpin" | "leftUpperBout" | "rightUpperBout" | "chestContact" | "neck" | "fingerboard" | "bridge"
    | "string1" | "string2" | "string3" | "string4"
    | "string1Peg" | "string2Peg" | "string3Peg" | "string4Peg"
    | `string${1 | 2 | 3 | 4}Stop${number}` | `string${1 | 2 | 3 | 4}Bow`
    | "endpinDraw" | "endpinScrew" | "screwTurn" | "grip" | "hair" | "hairFrog" | "hairTip" | "tip";
  /** Dimensions. */
  export type Dimension =
    | "bodyLength" | "lowerBout" | "waist" | "upperBout" | "bodyDepth" | "bodyStop"
    | "neckLength" | "neckWidth" | "endpinLength" | "boardLength" | "projection" | "bridgeHeight"
    | "stringSpacing" | "length" | "stickDiameter" | "hairDrop" | "frogLength" | "mass";
  /** Colored parts. */
  export type BowedColored = "back" | "rib" | "belly" | "board" | "bridge" | "string";
  export type Colored = BowedColored | "endpin";
  export type BowColored = "stick" | "screw" | "winding" | "hair" | "frog" | "tip";
  export const COLORS: Readonly<Record<Colored, string>> = {
    back: "#7a3b1e", rib: "#7a3b1e", belly: "#c98b44", board: "#1e1a18", bridge: "#d6b88e", string: "#c9cdd2", endpin: "#b9bcc2",
  };
  export const BOW_COLORS: Readonly<Record<BowColored, string>> = {
    stick: "#5c3317", screw: "#b9bcc2", winding: "#b9bcc2", hair: "#e8e0d0", frog: "#1e1a18", tip: "#5c3317",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bodyLength: "m", lowerBout: "m", waist: "m", upperBout: "m", bodyDepth: "m", bodyStop: "m",
    neckLength: "m", neckWidth: "m", endpinLength: "m", boardLength: "m", projection: "m",
    bridgeHeight: "m", stringSpacing: "m", length: "m", stickDiameter: "m", hairDrop: "m", frogLength: "m", mass: "kg",
  };
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    cello: {}, bow: {},
  };
  export const REFERENCE = {
    cello: {
      bodyLength: 0.755, lowerBout: 0.44, waist: 0.23, upperBout: 0.34, bodyDepth: 0.12, bodyStop: 0.4,
      neckLength: 0.29, neckWidth: 0.045, endpinLength: 0.3, boardLength: 0.58, projection: 0.081,
      bridgeHeight: 0.09, stringSpacing: 0.012, mass: 4,
    },
    bow: { length: 0.71, stickDiameter: 0.009, hairDrop: 0.02, frogLength: 0.055, mass: 0.08 },
  } as const;
  export const CHOICES = { kind: ["cello", "bow"] as const } as const;

  /** The end screw of a bow. */
  export interface IBowScrew {
    /** Its length, of the frog's. */
    readonly length: number;
    /** How far it turns either way, degrees. */
    readonly turn: number;
  }

  /** The winding on the stick. */
  export interface IWinding {
    /** Its diameter, of the stick's. */
    readonly thick: number;
    /** Its length, of the frog's. */
    readonly length: number;
  }

  /** The ribbon of hair, in stick diameters. */
  export interface IHair {
    readonly thick: number;
    readonly wide: number;
  }

  /** How a bow is made. */
  export interface IBowBuild {
    readonly screw?: Readonly<Partial<IBowScrew>>;
    readonly taper?: number;
    readonly winding?: Readonly<Partial<IWinding>>;
    readonly hair?: Readonly<Partial<IHair>>;
    readonly head?: number;
    readonly screwRadius?: number;
    readonly windingBore?: number;
    readonly frogWidth?: number;
    readonly bevel?: number;
    readonly tipOver?: number;
  }

  /** A waist corner along a bowed body outline. */
  export interface IWaistPoint {
    /** Half-width share of the waist dimension. */
    readonly wide: number;
    /** Vertical share along the body length. */
    readonly up: number;
  }

  /** Bout and waist profile of a bowed body outline. */
  export interface IOutline {
    /** Lower bout centre height and vertical semi-axis share of body length. */
    readonly lower: number;
    /** Upper bout depth from the top and vertical semi-axis share of body length. */
    readonly upper: number;
    /** Waist corners from lower to upper bout. */
    readonly waist: readonly IWaistPoint[];
    /** Degrees the lower bout runs past its widest point toward the waist. */
    readonly lowerEnd?: number;
    /** Degrees the upper bout runs past its widest point toward the waist. */
    readonly upperEnd?: number;
  }

  /** Sound-hole proportion relative to waist width and body length. */
  export interface ISoundHole {
    /** Offset from centreline in waist widths. */
    readonly across: number;
    /** Opening width in waist widths. */
    readonly width: number;
    /** Opening height in body lengths. */
    readonly length: number;
  }

  /** How a cello is made. */
  export interface ICelloBuild {
    /** Outer and inner scale shares of the hollow rib extrusion relative to the plates. */
    readonly ribs?: readonly [number, number];
    /** Thickness share of each plate (back and belly) relative to body depth. */
    readonly plate?: number;
    /** Bout and waist profile of the body outline. */
    readonly outline?: Readonly<Partial<IOutline>>;
    /** Sound-hole placement and size on the belly plate. */
    readonly soundHole?: Readonly<Partial<ISoundHole>>;
    /** Corner radius share of the sound-hole width. */
    readonly soundHoleCorner?: number;
    /** Height share of the knee contact pads relative to body length. */
    readonly kneeContact?: number;
  }

  export interface ICelloPartParams
    extends Readonly<Partial<Record<Exclude<keyof typeof REFERENCE.cello, "mass">, PartMeasure>>> {
    readonly kind: "cello";
    readonly build?: Readonly<ICelloBuild>;
    readonly kg?: number;
  }
  export interface IBowPartParams
    extends Readonly<Partial<Record<Exclude<keyof typeof REFERENCE.bow, "mass">, PartMeasure>>> {
    readonly kind: "bow";
    readonly build?: Readonly<IBowBuild>;
    readonly kg?: number;
  }
  export type IPartParams = ICelloPartParams | IBowPartParams;

  /** Default cello build values. */
  export const BUILD = {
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
    ribs: [0.97, 0.94],
    plate: 0.05,
    soundHole: { across: 0.32, width: 0.04, length: 0.17 },
    soundHoleCorner: 0.45,
    strings: { thick: 0.16, nut: 0.65 },
    endpin: { thick: 0.4, draw: 0.9, screw: { thick: 0.35, reach: 1, wing: 1, turn: 180 } },
    kneeContact: 0.15,
  } as const;

  /** Default cello bow build values. */
  export const BOW_BUILD = {
    screw: { length: 0.25, turn: 360 },
    taper: 0.72,
    winding: { thick: 1.16, length: 1.5 },
    hair: { thick: 0.2, wide: 0.9 },
    head: 1.2,
    screwRadius: 0.45,
    windingBore: 0.96,
    frogWidth: 1.2,
    bevel: 0.12,
    tipOver: 0.3,
  } as const;

  /** A cello or its bow as a composable part. */
  export function part(params: IPartParams = { kind: "cello" }): IAutoMoviePartAssembly {
    return declareCelloPart(params);
  }
}
