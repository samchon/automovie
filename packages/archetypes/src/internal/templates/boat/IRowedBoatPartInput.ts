import type { ISharedBoatPartInput } from "./ISharedBoatPartInput";

export interface IRowedBoatPartInput extends ISharedBoatPartInput {
  readonly oars?: "fitted" | "none";
}
