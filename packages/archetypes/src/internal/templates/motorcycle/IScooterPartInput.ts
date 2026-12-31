import type { ISharedInput } from "./ISharedInput";
import type { ScooterModel } from "./ScooterModel";

export interface IScooterPartInput extends ISharedInput {
  readonly kind: "scooter";
  readonly model?: ScooterModel | "specimen";
}
