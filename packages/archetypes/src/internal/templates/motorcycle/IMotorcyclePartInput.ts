import type { ISharedInput } from "./ISharedInput";
import type { MotorcycleModel } from "./MotorcycleModel";

export interface IMotorcyclePartInput extends ISharedInput {
  readonly kind?: "motorcycle";
  readonly model?: MotorcycleModel | "specimen";
}
