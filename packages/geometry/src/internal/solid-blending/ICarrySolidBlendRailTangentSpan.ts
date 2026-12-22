import type { CarrySolidBlendRailV2 } from "./CarrySolidBlendRailV2";
import type { ICarrySolidBlendRailCurve } from "./ICarrySolidBlendRailCurve";

export interface ICarrySolidBlendRailTangentSpan {
  knot: ICarrySolidBlendRailCurve;
  before: CarrySolidBlendRailV2;
  jump: CarrySolidBlendRailV2;
  width: number;
}
