import type { CarrySolidBlendRailV2 } from "./CarrySolidBlendRailV2";
import type { ICarrySolidBlendRailCurve } from "./ICarrySolidBlendRailCurve";

export interface ICarrySolidBlendRailAcross {
  at(c: number): ICarrySolidBlendRailCurve;
  bounds: CarrySolidBlendRailV2;
}
