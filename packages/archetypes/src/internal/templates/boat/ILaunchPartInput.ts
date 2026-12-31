import type { ISweptBoatPartInput } from "./ISweptBoatPartInput";

export interface ILaunchPartInput extends ISweptBoatPartInput {
  readonly kind: "launch";
}
