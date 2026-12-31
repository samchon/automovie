import type { IFrameRates } from "../least-work/IFrameRates";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { shiftRates } from "../least-work/shiftRates";
import { STILL_RATES } from "./STILL_RATES";

/** Bound a frame that is stated in another one by the bounds of both. */
export function joinRates(above: IFrameRates, own: IFrameRates): IFrameRates {
  if (above === STILL_RATES) return own;
  const { place }: IFrameRates = own.place[0] === 0 && own.place[1] === 0 ? above : shiftRates(above, own.place);
  return { place, turn: own.turn === STILL_RATES.turn ? above.turn : multiplyVariation(above.turn, own.turn) };
}
