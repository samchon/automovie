import type { KeyboardHardwareKind } from "./KeyboardHardwareKind";
import type { IKeyboardHardwareKindParams } from "./IKeyboardHardwareKindParams";

/**
 * The parameters: the kind, and any free dimension fixed to a value inside
 * its band.
 */
export type IKeyboardHardwareParams = {
  [K in KeyboardHardwareKind]: IKeyboardHardwareKindParams<K>;
}[KeyboardHardwareKind];
