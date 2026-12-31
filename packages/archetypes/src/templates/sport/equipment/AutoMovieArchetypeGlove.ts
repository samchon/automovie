import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareGlovePart } from "../../../internal/templates/sport-equipment/declareGlovePart";
/** Declares a fielder's glove or a catcher's mitt of baseball. */
export namespace AutoMovieArchetypeGlove {
  export type Kind = "fielder" | "catcher";
  export interface IStall { readonly id: string; readonly length: "length" | "middleLength" | "ringLength" | "littleLength" }
  export type Affordance = "hand" | "pocket" | "fold";
  export type Dimension = "thickness" | "length" | "width" | "mass" | "foldAngle";
  export type Colored = "leather" | "web";
  export const COLORS: Readonly<Record<Colored, string>> = { leather: "#7a4b2a", web: "#b08a5a" };
  export const KINDS: readonly Kind[] = ["fielder", "catcher"];
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = { thickness: "m", length: "m", width: "m", mass: "kg", foldAngle: "degrees" };
  export const REFERENCE: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>> = { fielder: { length: 0.3, width: 0.18, thickness: 0.07, mass: 0.6, foldAngle: 180 }, catcher: { length: 0.35, width: 0.18, thickness: 0.09, mass: 0.8, foldAngle: 180 } };
  export const CHOICES = { kind: ["fielder", "catcher"] as const } as const;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly kind?: Kind;
    readonly rules?: "official" | "free";
    readonly hand?: "left" | "right";
    readonly stalls?: readonly IStall[];
    readonly webStraps?: number;
    readonly middleLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly ringLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly littleLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly leather?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly fingerRoot?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly heelLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly tipLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly tipShare?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly corner?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly thumbLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly thumbWidth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly webTop?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly webBottom?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly webDepth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly webThickness?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly webGap?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly strapWidth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly backOpening?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly pocketWidth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly pocketLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly { return declareGlovePart(params); }
}
