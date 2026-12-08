import type { KeyboardHardwareFigures } from "./KeyboardHardwareFigures";
import type { KeyboardHardwareModel } from "./KeyboardHardwareModel";

export interface IKeyboardHardwareModel {
  name: KeyboardHardwareModel | undefined;
  figures: KeyboardHardwareFigures;
}
