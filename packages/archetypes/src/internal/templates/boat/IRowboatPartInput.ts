import type { BoatRowboatModel } from "./BoatRowboatModel";
import type { IRowedBoatPartInput } from "./IRowedBoatPartInput";

export interface IRowboatPartInput extends IRowedBoatPartInput {
  readonly kind: "rowboat";
  readonly model?: BoatRowboatModel | "specimen";
}
