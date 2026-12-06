import type { ITypeTextPressesKeysItem } from "./ITypeTextPressesKeysItem";

/**
 * One key of the text, its hand and its press, seconds since typing starts.
 */
export interface IStroke extends ITypeTextPressesKeysItem {
  press: number;
}
