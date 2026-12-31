import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareSkateboardPart } from "../../../internal/templates/sport-equipment/declareSkateboardPart";
/** A skateboard with its trucks and wheels. */
export namespace AutoMovieArchetypeSkateboard {
  export type Model = "7.75x31.75" | "8.5x33.5";
  export type Affordance = "top" | "nose" | "tail" | "frontStance" | "rearStance" | "tailFace" | "tailStance" | "frontLean" | "backLean" | `${"front" | "back"}-${"left" | "right"}-spin` | `${"front" | "rear"}${"Left" | "Right"}WheelRest`;
  export type Dimension = "width" | "length" | "wheelbase" | "tread" | "baseplate" | "wheel" | "truck" | "mass";
  export const MODELS: Readonly<Record<Model, Readonly<Partial<Record<Dimension, number>>>>> = {
    "7.75x31.75": { width: 7.75 * 0.0254, length: 31.75 * 0.0254, wheelbase: 14 * 0.0254 },
    "8.5x33.5": { width: 8.5 * 0.0254, length: 33.5 * 0.0254, wheelbase: 15 * 0.0254 },
  };
  export const REFERENCE = { mass: 3, tread: 0.032, baseplate: 0.08 } as const;
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = { width: "m", length: "m", wheelbase: "m", tread: "m", baseplate: "m", wheel: "m", truck: "m", mass: "kg" };
  export const COLORS: Readonly<Record<"deck" | "trucks" | "wheels", string>> = { deck: "#c8a77a", trucks: "#9aa1a8", wheels: "#f2efe6" };
  export const CHOICES = { model: ["7.75x31.75", "8.5x33.5"] as const } as const;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly model?: Model; readonly colors?: Readonly<Partial<Record<"deck" | "trucks" | "wheels", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareSkateboardPart(params); }
}
