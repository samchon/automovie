import type { IHumanDigitNailRow } from "./IHumanDigitNailRow";
import type { IHumanDigitNailsParams } from "./IHumanDigitNailsParams";

/** All construction inputs that can affect one digit's nail, in isolation. */
export interface IHumanResolvedDigitNailParams extends IHumanDigitNailsParams {
  /** The biometric row and distal frame binding for the requested ray. */
  readonly rows: readonly [IHumanDigitNailRow];
}
