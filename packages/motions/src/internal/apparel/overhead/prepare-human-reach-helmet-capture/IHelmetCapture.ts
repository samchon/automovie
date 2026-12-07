import type { IHelmetRoute } from "../IHelmetRoute";

export interface IHelmetCapture extends IHelmetRoute {
  capture: number;
  lifted: number;
  carried: number;
}
