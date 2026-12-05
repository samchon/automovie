import type { KeyboardHardwareKind } from "./KeyboardHardwareKind";
import type { KeyboardHardwareDimension } from "./KeyboardHardwareDimension";
import type { IKeyboardHardwareKindModels } from "./IKeyboardHardwareKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface IKeyboardHardwareKindParams<K extends KeyboardHardwareKind> extends Partial<
  Record<KeyboardHardwareDimension, number>
> {
  /**
   * Which keyboard.
   */
  kind: K;

  /**
   * The kind's model; drawn from the seed when absent.
   */
  model?: IKeyboardHardwareKindModels[K];

  /**
   * The model's id, unique in a scene; `keyboard` when absent.
   */
  id?: string;
}
