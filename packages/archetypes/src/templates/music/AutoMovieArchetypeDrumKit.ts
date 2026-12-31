import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareDrumKitPart } from "../../internal/templates/drum-kit/declareDrumKitPart";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/** Declares the seated drum kit of a band. */
export namespace AutoMovieArchetypeDrumKit {
  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Affordance ids. */
  export type Affordance =
    | "seat" | "snare" | "tomHigh" | "tomFloor" | "bassDrum"
    | "hiHat" | "rideCymbal" | "crashCymbal"
    | "kickPedal" | "hiHatPedal" | "kickPlate" | "hiHatPlate"
    | "kickBeater" | "hiHatRod" | "rideTilt" | "crashTilt";

  /** Dimensions. */
  export type Dimension =
    | "throneHeight" | "throneDiameter" | "bassDiameter" | "bassDepth"
    | "snareDiameter" | "snareDepth" | "snareHeight"
    | "tomDiameter" | "tomDepth" | "tomHeight"
    | "floorTomDiameter" | "floorTomDepth"
    | "hiHatDiameter" | "hiHatHeight" | "hiHatGap"
    | "cymbalDiameter" | "rideHeight" | "crashHeight"
    | "pedalLength" | "pedalHeight" | "pedalTravel"
    | "standDiameter" | "standSpread"
    | "snareSide" | "snareBack" | "tomSide" | "tomFront"
    | "floorTomSide" | "floorTomBack" | "hiHatSide" | "hiHatBack"
    | "rideSide" | "rideFront" | "crashSide" | "crashFront" | "throneBack" | "mass";

  export interface IHoop { wide: number; height: number; proud: number; }
  export interface IDrum { shell: number; skin: number; hoop: IHoop; }
  export interface IBeater { axle: number; rod: number; head: number; gearing: number; bar: number; wire: number; }
  export interface IBellRow { up: number; wide: number; }
  export interface IFelt { stiffness: number; damping: number; friction: number; }
  export interface ICymbal { bow: number; bell: readonly IBellRow[]; tilt: number; felt: IFelt; struck: number; }
  export interface IPedal { plate: number; thickness: number; bevel: number; frame: number; rail: number; heel: number; behind: number; toe: number; under: number; }
  export interface ILegs { throne: number; snare: number; floorTom: number; }
  export interface IStand { leg: number; bore: number; spike: number; felt: number; feltWide: number; nut: { readonly width: number; readonly height: number }; overHung: number; overHiHat: number; overPedal: number; }
  export interface IFeet { throne: number; snare: number; cymbal: number; }
  export type Legs = readonly [number, number, number];
  export interface IHeadings { throne: Legs; snare: Legs; floorTom: Legs; hiHat: Legs; rideCymbal: Legs; crashCymbal: Legs; }
  export interface ISeat { height: number; edge: number; bevel: number; }
  export interface ISpurs { along: number; out: number; }
  export interface IBuild { beater: IBeater; cymbal: ICymbal; drum: IDrum; pedal: IPedal; legs: ILegs; spurs: ISpurs; stand: IStand; feet: IFeet; headings: IHeadings; seat: ISeat; }

  export const BUILD: Readonly<IBuild> = {
    beater: { axle: 0.175, rod: 0.345, head: 0.18, gearing: 3.5, bar: 0.6, wire: 0.5 },
    cymbal: {
      bow: 0.01,
      bell: [{ up: 0, wide: 0.24 }, { up: 0.025, wide: 0.18 }, { up: 0.04, wide: 0.1 }],
      tilt: 5,
      felt: { stiffness: 0.5, damping: 0.01, friction: 0.002 },
      struck: 0.36,
    },
    drum: { shell: 0.02, skin: 0.03, hoop: { wide: 1.04, height: 0.08, proud: 0.02 } },
    pedal: { plate: 0.4, thickness: 0.05, bevel: 0.01, frame: 0.48, rail: 0.04, heel: 0.12, behind: 0.02, toe: 1.05, under: 0.9 },
    stand: { leg: 0.7, bore: 0.6, spike: 0.4, felt: 0.25, feltWide: 2, nut: { width: 1, height: 0.5 }, overHung: 2.5, overHiHat: 3, overPedal: 0.15 },
    feet: { throne: 0.2, snare: 0.2, cymbal: 0.6 },
    headings: { throne: [60, 180, 300], snare: [0, 120, 240], floorTom: [60, 180, 300], hiHat: [0, 90, 270], rideCymbal: [0, 120, 240], crashCymbal: [60, 180, 300] },
    seat: { height: 0.2, edge: 0.92, bevel: 0.03 },
    legs: { throne: 0.5, snare: 0.45, floorTom: 0.52 },
    spurs: { along: 0.8, out: 0.55 },
  };

  export type Colored = "chrome" | "steel" | "felt" | "seat" | "beater" | "plate" | "heel" | "shell" | "skin" | "cymbal";
  export const COLORS: Readonly<Record<Colored, string>> = {
    chrome: "#c9cdd2", steel: "#6e7378", felt: "#3a3d42", seat: "#26282c", beater: "#e8e0cf",
    plate: "#9aa0a6", heel: "#4a4d52", shell: "#b03a2e", skin: "#efe9dc", cymbal: "#c9a84c",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    throneHeight: "m", throneDiameter: "m", bassDiameter: "m", bassDepth: "m",
    snareDiameter: "m", snareDepth: "m", snareHeight: "m", tomDiameter: "m", tomDepth: "m", tomHeight: "m",
    floorTomDiameter: "m", floorTomDepth: "m", hiHatDiameter: "m", hiHatHeight: "m", hiHatGap: "m",
    cymbalDiameter: "m", rideHeight: "m", crashHeight: "m", pedalLength: "m", pedalHeight: "m",
    pedalTravel: "degrees", standDiameter: "m", standSpread: "m", snareSide: "m", snareBack: "m",
    tomSide: "m", tomFront: "m", floorTomSide: "m", floorTomBack: "m", hiHatSide: "m", hiHatBack: "m",
    rideSide: "m", rideFront: "m", crashSide: "m", crashFront: "m", throneBack: "m", mass: "kg",
  };
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {};
  export const REFERENCE = {
    throneHeight: 0.5, throneDiameter: 0.34, bassDiameter: 22 * INCH, bassDepth: 17 * INCH,
    snareDiameter: 14 * INCH, snareDepth: 5.5 * INCH, snareHeight: 0.65, tomDiameter: 12 * INCH,
    tomDepth: 8 * INCH, tomHeight: 0.82, floorTomDiameter: 16 * INCH, floorTomDepth: 15 * INCH,
    hiHatDiameter: 0.36, hiHatHeight: 0.85, hiHatGap: 0.05, cymbalDiameter: 0.5,
    rideHeight: 1, crashHeight: 1.15, pedalLength: 0.28, pedalHeight: 0.07, pedalTravel: 12,
    standDiameter: 0.024, standSpread: 0.2, snareSide: 0.27, snareBack: 0.27, tomSide: 0.19,
    tomFront: 0.21, floorTomSide: 0.45, floorTomBack: 0.27, hiHatSide: 0.6, hiHatBack: 0.27,
    rideSide: 0.6, rideFront: 0.12, crashSide: 0.48, crashFront: 0.45, throneBack: 0.6, mass: 30,
  } as const satisfies Readonly<Record<Dimension, number>>;

  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly kg?: number;
  }

  /** A seated kit as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDrumKitPart(params);
  }
}
