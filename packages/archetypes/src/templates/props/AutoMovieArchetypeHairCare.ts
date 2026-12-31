import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareHairCarePart } from "../../internal/templates/haircare/declareHairCarePart";

/** Declares a paddle or round hairbrush and a pistol-grip hairdryer. */
export namespace AutoMovieArchetypeHairCare {
  /** Kinds of hair-care tool. */
  export type Kind = "hairbrush" | "hairdryer";
  /** Public places and controls. */
  export type Affordance = "grip" | "bristleFace" | "powerSwitch" | "powerSwitchPush" | "nozzle" | "cordTail";
  /** Round brush dimensions. */
  export type RoundBrushDimension = "handleLength" | "handleWidth" | "handleThickness" | "headLength" | "headWidth" | "bristleLength" | "mass";
  /** Paddle brush dimensions. */
  export type PaddleDimension = RoundBrushDimension | "headThickness";
  /** Hairdryer dimensions. */
  export type DryerDimension = "bodyDiameter" | "bodyLength" | "nozzleDiameter" | "nozzleLength" | "handleLength" | "handleWidth" | "handleDepth" | "switchTravel" | "mass";
  /** Any dimension. */
  export type Dimension = PaddleDimension | DryerDimension | "bristleRadius" | "bristleSpacing" | "handleSetback" | "motorMass";
  /** Dryer build proportions. */
  export interface IDryerBuild {
    readonly intake: number;
    readonly intakeBore: number;
    readonly bore: number;
    readonly shoulder: number;
    readonly narrowing: number;
    readonly nozzleBore: number;
    readonly tip: number;
    readonly tipBore: number;
    readonly motor: number;
    readonly motorEnd: number;
    readonly grilleBack: number;
    readonly grilleRing: number;
    readonly grilleReach: number;
    readonly grilleWire: number;
    readonly spokeWire: number;
    readonly spokes: number;
    readonly corner: number;
    readonly root: number;
    readonly switchPlace: number;
    readonly switchWidth: number;
    readonly switchHeight: number;
    readonly switchDepth: number;
  }
  /** Paddle brush build proportions. */
  export interface IPaddleBuild { readonly neck: number; readonly cushion: number; readonly dome: number; readonly field: number; readonly face: number }
  /** Round brush build proportions. */
  export interface IRoundBuild { readonly first: number; readonly last: number; readonly root: number }
  /** Default builds. */
  export const DRYER_BUILD: Readonly<IDryerBuild> = {
    intake: 0.8, intakeBore: 0.7, bore: 0.9, shoulder: 0.15, narrowing: 0.8, nozzleBore: 0.85,
    tip: 0.85, tipBore: 0.7, motor: 0.45, motorEnd: 0.6, grilleBack: 0.03, grilleRing: 0.6,
    grilleReach: 0.75, grilleWire: 0.02, spokeWire: 0.03, spokes: 12, corner: 0.15, root: 0.1,
    switchPlace: 0.75, switchWidth: 0.5, switchHeight: 0.15, switchDepth: 0.12,
  };
  export const PADDLE_BUILD: Readonly<IPaddleBuild> = { neck: 0.14, cushion: 0.84, dome: 0.5, field: 0.56, face: 0.64 };
  export const ROUND_BUILD: Readonly<IRoundBuild> = { first: 0.1, last: 0.9, root: 0.9 };
  /** Colours. */
  export type PaddleColored = "handle" | "bristle" | "head" | "cushion";
  export type RoundColored = "handle" | "bristle" | "barrel";
  export type DryerColored = "body" | "dark" | "switch";
  export const COLORS: Readonly<{
    paddle: Readonly<Record<PaddleColored, string>>;
    round: Readonly<Record<RoundColored, string>>;
    hairdryer: Readonly<Record<DryerColored, string>>;
  }> = {
    paddle: { handle: "#5a2a3a", bristle: "#201c1a", head: "#5a2a3a", cushion: "#c9899b" },
    round: { handle: "#5a2a3a", bristle: "#201c1a", barrel: "#9a6b4a" },
    hairdryer: { body: "#2f3742", dark: "#15181d", switch: "#d8d8da" },
  };
  /** Reference dimensions. */
  export const REFERENCE: Readonly<{
    hairbrush: Readonly<Record<PaddleDimension, number>> & { readonly head: "paddle" };
    round: Readonly<Record<RoundBrushDimension, number>> & { readonly head: "round" };
    hairdryer: Readonly<Record<DryerDimension, number>>;
  }> = {
    hairbrush: { head: "paddle", handleLength: 0.0986, handleWidth: 0.032, handleThickness: 0.018, headLength: 0.13, headWidth: 0.0762, headThickness: 0.018, bristleLength: 0.014, mass: 0.12 },
    round: { head: "round", handleLength: 0.12, handleWidth: 0.028, handleThickness: 0.022, headLength: 0.12, headWidth: 0.043, bristleLength: 0.012, mass: 0.09 },
    hairdryer: { bodyDiameter: 0.09, bodyLength: 0.19, nozzleDiameter: 0.055, nozzleLength: 0.05, handleLength: 0.13, handleWidth: 0.032, handleDepth: 0.038, switchTravel: 0.008, mass: 0.55 },
  };
  /** Choices. */
  export const CHOICES = { kind: ["hairbrush", "hairdryer"] as const } as const;
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Paddle brush params. */
  export interface IPaddlePartParams extends Readonly<Partial<Record<Exclude<PaddleDimension, "mass">, PartMeasure>>> {
    readonly kind?: "hairbrush";
    readonly head?: "paddle";
    readonly build?: Readonly<Partial<IPaddleBuild>>;
    readonly colors?: Readonly<Partial<Record<PaddleColored, string>>>;
    readonly bristleRadius?: PartMeasure;
    readonly bristleSpacing?: PartMeasure;
    readonly bristleField?: readonly number[];
    readonly kg?: number;
  }
  /** Round brush params. */
  export interface IRoundPartParams extends Readonly<Partial<Record<Exclude<RoundBrushDimension, "mass">, PartMeasure>>> {
    readonly kind?: "hairbrush";
    readonly head: "round";
    readonly build?: Readonly<Partial<IRoundBuild>>;
    readonly colors?: Readonly<Partial<Record<RoundColored, string>>>;
    readonly bristleRadius?: PartMeasure;
    readonly rings?: number;
    readonly ringBristles?: number;
    readonly kg?: number;
  }
  /** Dryer params. */
  export interface IDryerPartParams extends Readonly<Partial<Record<Exclude<DryerDimension, "mass">, PartMeasure>>> {
    readonly kind: "hairdryer";
    readonly build?: Readonly<Partial<IDryerBuild>>;
    readonly colors?: Readonly<Partial<Record<DryerColored, string>>>;
    readonly handleSetback?: PartMeasure;
    readonly motorMass?: number;
    readonly kg?: number;
  }
  /** Any hair-care tool params. */
  export type IPartParams = IPaddlePartParams | IRoundPartParams | IDryerPartParams;
  /** Declare a hair-care tool on the origin. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHairCarePart(params, REFERENCE, { paddle: PADDLE_BUILD, round: ROUND_BUILD, dryer: DRYER_BUILD }, COLORS);
  }
}
