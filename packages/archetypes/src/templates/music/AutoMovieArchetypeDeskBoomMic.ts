import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareDeskBoomMicPart } from "../../internal/templates/desk-boom-mic/declareDeskBoomMicPart";

/** Declares a desk-clamped spring boom microphone with a pop filter. */
export namespace AutoMovieArchetypeDeskBoomMic {
  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Affordance ids. */
  export type Affordance =
    | "deskClamp"
    | "armGrip"
    | "micMount"
    | "popFilterFace"
    | "baseYaw"
    | "lowerPitch"
    | "upperPitch"
    | "headTilt"
    | "popRemoval";

  /** Authored dimensions. */
  export type AuthoredDimension =
    | "clampWidth" | "clampDepth" | "jawThickness" | "tableThickness" | "postHeight"
    | "armDiameter" | "lowerRise" | "lowerReach" | "upperDrop" | "upperReach"
    | "springDiameter" | "micDiameter" | "micLength" | "popDiameter" | "popThickness"
    | "popGap" | "popTravel" | "yawTravel" | "lowerTravel" | "upperTravel"
    | "headDown" | "headUp" | "mass";

  /** Stated sizes and derived lowerLength. */
  export type Dimension = AuthoredDimension | "lowerLength";

  /** Spring ends in shares of arm length. */
  export interface ISpring { from: number; to: number; }
  /** Springs of both arms. */
  export interface ISprings { lower: ISpring; upper: ISpring; }
  /** Shock ring in microphone diameters. */
  export interface IRing { radius: number; tube: number; cord: number; }
  /** How an arm is made. */
  export interface IBuild { post: number; springs: ISprings; ring: IRing; popArm: number; jawBevel: number; }

  /** Default build. */
  export const BUILD: Readonly<IBuild> = {
    post: 1.4,
    springs: { lower: { from: 0.55, to: 0.9 }, upper: { from: 0.1, to: 0.5 } },
    ring: { radius: 1, tube: 0.08, cord: 0.03 },
    popArm: 0.4,
    jawBevel: 0.15,
  };

  /** Colored parts. */
  export type Colored = "body" | "post" | "spring" | "ring" | "cord" | "microphone" | "popFilter" | "popArm";

  /** Default colors. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#2b2d31", post: "#4a4d52", spring: "#9aa0a6", ring: "#222428",
    cord: "#3a3d42", microphone: "#1f2124", popFilter: "#26282c", popArm: "#4a4d52",
  };

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    clampWidth: "m", clampDepth: "m", jawThickness: "m", tableThickness: "m", postHeight: "m",
    armDiameter: "m", lowerRise: "m", lowerReach: "m", upperDrop: "m", upperReach: "m",
    springDiameter: "m", micDiameter: "m", micLength: "m", popDiameter: "m", popThickness: "m",
    popGap: "m", popTravel: "m", yawTravel: "degrees", lowerTravel: "degrees", upperTravel: "degrees",
    headDown: "degrees", headUp: "degrees", mass: "kg", lowerLength: "m",
  };

  /** Bands (none sampled). */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {};

  /** Reference arm measurements. */
  export const REFERENCE: Readonly<Record<AuthoredDimension, number>> = {
    clampWidth: 0.05, clampDepth: 0.07, jawThickness: 0.012, tableThickness: 0.03,
    postHeight: 0.08, armDiameter: 0.022, lowerRise: 0.3, lowerReach: 0.15,
    upperDrop: 0.08, upperReach: 0.28, springDiameter: 0.01, micDiameter: 0.05,
    micLength: 0.16, popDiameter: 0.14, popThickness: 0.006, popGap: 0.05,
    popTravel: 0.1, yawTravel: 170, lowerTravel: 40, upperTravel: 40,
    headDown: 15, headUp: 40, mass: 1.6,
  };

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<AuthoredDimension, "mass">, PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly kg?: number;
  }

  /** A boom arm as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDeskBoomMicPart(params);
  }
}
