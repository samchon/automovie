import { SKATEBOARD_MODELS } from "../../../internal/templates/sport-equipment/SKATEBOARD_MODELS";
import { SKATEBOARD_REFERENCE } from "../../../internal/templates/sport-equipment/SKATEBOARD_REFERENCE";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareSkateboardPart } from "../../../internal/templates/sport-equipment/declareSkateboardPart";

/** A skateboard with its trucks and wheels. */
export namespace AutoMovieArchetypeSkateboard {
  export type Model = "7.75x31.75" | "8.5x33.5" | "specimen";
  export type Affordance = "top" | "nose" | "tail" | "frontStance" | "rearStance" | "tailFace" | "tailStance" | `${"front" | "back"}Lean` | `${"front" | "back"}-${"left" | "right"}-spin` | `${"front" | "rear"}${"Left" | "Right"}WheelRest`;
  export type Dimension = "width" | "length" | "wheelbase" | "thickness" | "truck" | "wheel" | "tread" | "baseplate" | "nose" | "tail" | "kick" | "corner" | "pop" | "lean" | "pivot" | "noseReach" | "tailReach" | "mass";
  export type Free = Exclude<Dimension, "width" | "length" | "wheelbase" | "tread" | "baseplate" | "noseReach" | "tailReach" | "mass">;
  export type Colored = "deck" | "trucks" | "wheels";
  export const MODELS: Readonly<Record<Exclude<Model, "specimen">, Readonly<Partial<Record<Dimension, number>>>>> = SKATEBOARD_MODELS;
  export const REFERENCE: Readonly<Record<Free, number>> = SKATEBOARD_REFERENCE;
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = {
    width: "m", length: "m", wheelbase: "m", thickness: "m", truck: "m", wheel: "m", tread: "m", baseplate: "m", nose: "m", tail: "m", kick: "degrees", corner: "m", pop: "m", lean: "degrees", pivot: "degrees", noseReach: "m", tailReach: "m", mass: "kg",
  };
  export const COLORS: Readonly<Record<Colored, string>> = { deck: "#c8a77a", trucks: "#9aa1a8", wheels: "#f2efe6" };
  export const CHOICES = { model: ["7.75x31.75", "8.5x33.5"] as const } as const;
  export interface IPartParams extends Readonly<Partial<Record<Free | "width" | "length" | "wheelbase" | "tread" | "baseplate", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly model?: Model;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly { return declareSkateboardPart(params); }
}
