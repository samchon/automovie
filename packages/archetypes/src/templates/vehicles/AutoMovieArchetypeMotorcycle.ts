import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AnyMotorcyclePartInput } from "../../internal/templates/motorcycle/AnyMotorcyclePartInput";
import type { IMotorcycleBuild } from "../../internal/templates/motorcycle/IMotorcycleBuild";
import type { IMotorcyclePartInput } from "../../internal/templates/motorcycle/IMotorcyclePartInput";
import type { IScooterPartInput } from "../../internal/templates/motorcycle/IScooterPartInput";
import { MOTORCYCLE_BUILD } from "../../internal/templates/motorcycle/MOTORCYCLE_BUILD";
import { MOTORCYCLE_COLORS } from "../../internal/templates/motorcycle/MOTORCYCLE_COLORS";
import { MOTORCYCLE_LEAN } from "../../internal/templates/motorcycle/MOTORCYCLE_LEAN";
import { MOTORCYCLE_MODELS } from "../../internal/templates/motorcycle/MOTORCYCLE_MODELS";
import { MOTORCYCLE_UNITS } from "../../internal/templates/motorcycle/MOTORCYCLE_UNITS";
import type { MotorcycleAffordance } from "../../internal/templates/motorcycle/MotorcycleAffordance";
import type { MotorcycleColored } from "../../internal/templates/motorcycle/MotorcycleColored";
import type { MotorcycleDimension } from "../../internal/templates/motorcycle/MotorcycleDimension";
import type { MotorcycleFeet } from "../../internal/templates/motorcycle/MotorcycleFeet";
import type { MotorcycleKind } from "../../internal/templates/motorcycle/MotorcycleKind";
import { declareMotorcyclePart } from "../../internal/templates/motorcycle/declareMotorcyclePart";

/** A motorcycle or step-through scooter with steering fork, spoked wheels, pegs or floorboard/shield, and lamps. */
export namespace AutoMovieArchetypeMotorcycle {
  export type Kind = MotorcycleKind;
  export type Feet = MotorcycleFeet;
  export type MotorcycleModel = keyof typeof MOTORCYCLE_MODELS.motorcycle | "specimen";
  export type ScooterModel = keyof typeof MOTORCYCLE_MODELS.scooter | "specimen";
  export type Affordance = MotorcycleAffordance;
  export type Dimension = MotorcycleDimension;
  export type Colored = MotorcycleColored;
  export type IBuild = IMotorcycleBuild;
  export type IMotorcyclePartParams = IMotorcyclePartInput;
  export type IScooterPartParams = IScooterPartInput;
  export type IPartParams = AnyMotorcyclePartInput;

  export const KINDS: readonly Kind[] = ["motorcycle", "scooter"];
  export const CHOICES = { kind: KINDS, feet: ["pegs", "board"] as const } as const;
  export const LEAN = MOTORCYCLE_LEAN;
  export const MODELS = MOTORCYCLE_MODELS;
  export const BUILD: Readonly<IBuild> = MOTORCYCLE_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = MOTORCYCLE_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = MOTORCYCLE_UNITS;
  export const REFERENCE: Readonly<Record<"seatHeight" | "wheelbase" | "width" | "wheelDiameter" | "frontWheelDiameter" | "mass", number>> = {
    seatHeight: 0.785,
    wheelbase: 1.41,
    width: 0.8,
    wheelDiameter: MOTORCYCLE_MODELS.motorcycle.cb500Hornet.wheelDiameter,
    frontWheelDiameter: MOTORCYCLE_MODELS.motorcycle.cb500Hornet.frontWheelDiameter,
    mass: 191,
  };

  /** Declare the motorcycle or scooter assembly with steering fork hinge, spoked wheels and rolling bands. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareMotorcyclePart(params);
  }
}
