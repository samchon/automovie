import { HAIR_CARE_REFERENCE } from "../../internal/templates/haircare/HAIR_CARE_REFERENCE";
import { HAIR_CARE_PADDLE_BUILD } from "../../internal/templates/haircare/HAIR_CARE_PADDLE_BUILD";
import { HAIR_CARE_ROUND_BUILD } from "../../internal/templates/haircare/HAIR_CARE_ROUND_BUILD";
import { HAIR_CARE_DRYER_BUILD } from "../../internal/templates/haircare/HAIR_CARE_DRYER_BUILD";
import { HAIR_CARE_COLORS } from "../../internal/templates/haircare/HAIR_CARE_COLORS";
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
  export const DRYER_BUILD: Readonly<IDryerBuild> = HAIR_CARE_DRYER_BUILD;
  export const PADDLE_BUILD: Readonly<IPaddleBuild> = HAIR_CARE_PADDLE_BUILD;
  export const ROUND_BUILD: Readonly<IRoundBuild> = HAIR_CARE_ROUND_BUILD;
  /** Colours. */
  export type PaddleColored = "handle" | "bristle" | "head" | "cushion";
  export type RoundColored = "handle" | "bristle" | "barrel";
  export type DryerColored = "body" | "dark" | "switch";
  export const COLORS: Readonly<{
    paddle: Readonly<Record<PaddleColored, string>>;
    round: Readonly<Record<RoundColored, string>>;
    hairdryer: Readonly<Record<DryerColored, string>>;
  }> = HAIR_CARE_COLORS;
  /** Reference dimensions. */
  export const REFERENCE: Readonly<{
    hairbrush: Readonly<Record<PaddleDimension, number>> & { readonly head: "paddle" };
    round: Readonly<Record<RoundBrushDimension, number>> & { readonly head: "round" };
    hairdryer: Readonly<Record<DryerDimension, number>>;
  }> = HAIR_CARE_REFERENCE;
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
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHairCarePart(params);
  }
}
