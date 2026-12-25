import type { IHumanLashProfile } from "../../internal/eyelashes/IHumanLashProfile";
import type { IHumanAppearanceProfile } from "./hair/IHumanAppearanceProfile";

/** Scalp hair, brows and lashes on one rendered instance. */
export interface IHumanCaptureFinish {
  /** What the layers built. */
  readonly profile: IHumanAppearanceProfile & { readonly lashes: IHumanLashProfile };

  /**
   * Pose the brows and lashes on the drawn skin. Call it after every placement. Those
   * that cannot follow stay as they last lay, and standard error names the reason.
   */
  update(): void;

  /** Remove the layers, the last one first. Repeat calls do nothing. */
  dispose(): void;
}
