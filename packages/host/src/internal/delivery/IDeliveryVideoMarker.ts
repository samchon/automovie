import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/** One detector transition printed on a carrier frame. */
export interface IDeliveryVideoMarker {
  detector: Extract<
    IAutoMovieDeliveryContentAudit.Detector,
    "black" | "frozen"
  >;
  edge: "start" | "end";
  carrier: number;
  ptsTime: string;
}
