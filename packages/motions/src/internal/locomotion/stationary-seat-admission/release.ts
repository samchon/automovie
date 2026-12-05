import type { IHandover as IStationarySeatAdmissionHandover } from "./IHandover";
import type { IExchange as IStationarySeatAdmissionExchange } from "./IExchange";

/**
 * Final placement owns its bound paths, so it needs no trial receipts.
 */
export function release(handover: IStationarySeatAdmissionHandover): void {
  const exchange: IStationarySeatAdmissionExchange | undefined = handover.seating;
  if (exchange === undefined) return;
  exchange.previous = undefined;
  exchange.last.length = 0;
}
