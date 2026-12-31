import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareSkateboardPart } from "../../../internal/templates/sport-equipment/declareSkateboardPart";

/** A skateboard with its trucks and wheels. */
export namespace AutoMovieArchetypeSkateboard {
  export type Model = "7.75x31.75" | "8.5x33.5" | "specimen";
  export type Affordance = "top" | "nose" | "tail" | "frontStance" | "rearStance" | "tailFace" | "tailStance" | `${"front" | "back"}Lean` | `${"front" | "back"}-${"left" | "right"}-spin` | `${"front" | "rear"}${"Left" | "Right"}WheelRest`;
  export type Dimension = "width" | "length" | "wheelbase" | "thickness" | "truck" | "wheel" | "tread" | "baseplate" | "nose" | "tail" | "kick" | "corner" | "pop" | "lean" | "pivot" | "noseReach" | "tailReach" | "mass";
  export type Free = Exclude<Dimension, "width" | "length" | "wheelbase" | "tread" | "baseplate" | "noseReach" | "tailReach" | "mass">;
  export type Colored = "deck" | "trucks" | "wheels";
  export const MODELS: Readonly<Record<Exclude<Model, "specimen">, Readonly<Partial<Record<Dimension, number>>>>> = {
    "7.75x31.75": { width: 7.75 * 0.0254, length: 31.75 * 0.0254, wheelbase: 14 * 0.0254 },
    "8.5x33.5": { width: 8.5 * 0.0254, length: 33.5 * 0.0254, wheelbase: 15 * 0.0254 },
  };
  export const REFERENCE: Readonly<Record<Free, number>> = {
    thickness: (7 / 16) * 0.0254,
    truck: 55 * 0.001,
    wheel: 52 * 0.001,
    nose: 0.17,
    tail: 0.16,
    kick: 20,
    corner: 0.08,
    pop: 0.03,
    lean: 15,
    pivot: 45,
  };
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
