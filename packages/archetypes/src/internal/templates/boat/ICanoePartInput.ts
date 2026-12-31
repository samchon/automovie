import type { BoatCanoeModel } from "./BoatCanoeModel";
import type { BoatLayup } from "./BoatLayup";
import type { ISharedBoatPartInput } from "./ISharedBoatPartInput";

export interface ICanoePartInput extends ISharedBoatPartInput {
  readonly kind: "canoe";
  readonly model?: BoatCanoeModel | "specimen";
  readonly layup?: BoatLayup;
}
