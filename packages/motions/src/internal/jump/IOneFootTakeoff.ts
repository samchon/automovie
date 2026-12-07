import type { IOneFootPush } from "./IOneFootPush";

/** A one-foot take-off from a still or moving entry. */
export interface IOneFootTakeoff extends IOneFootPush {
  type: "takeoff";
  arms: boolean;
}
