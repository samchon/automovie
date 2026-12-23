import type { IDeliveryVideoDetector } from "./IDeliveryVideoDetector";

/** One detector transition printed on a carrier frame. */
export interface IDeliveryVideoMarker {
  detector: IDeliveryVideoDetector;
  edge: "start" | "end";
  carrier: number;
  ptsTime: string;
}
