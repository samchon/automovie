import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { shapeHumanLimb } from "./shapeHumanLimb";

/** Angular factors shared by the successive section fits of one immutable set of marks. */
export interface IHumanLimbAngles {
  readonly swellings: IHumanLimbForm["swellings"];
  readonly columns: shapeHumanLimb.ILifts["columns"];
  axesAt?: shapeHumanLimb.ILifts["axesAt"];
}
