import type { deliveryFailure } from "./deliveryFailure";
import type { IDeliveryTarget } from "./IDeliveryTarget";

/** Why a clip cannot be captured with the channels it was asked for. */
export interface IDeliveryLoss {
  /** The channel to leave out, or null when the clip itself does not answer. */
  readonly target: IDeliveryTarget | null;
  readonly problem: Parameters<typeof deliveryFailure>;
}
