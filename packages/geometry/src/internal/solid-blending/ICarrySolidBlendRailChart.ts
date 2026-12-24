
import type { CarrySolidBlendRailV2 } from "./CarrySolidBlendRailV2";
import type { ICarrySolidBlendRailCurve } from "./ICarrySolidBlendRailCurve";
import type {
  IAutoMovieConstructionPortField,
} from "../../geometry/construction/IAutoMovieConstructionPortField";

export interface ICarrySolidBlendRailChart {
  at(c: number): ICarrySolidBlendRailCurve;
  jerk(c: number): CarrySolidBlendRailV2;
  u: IAutoMovieConstructionPortField.IField;
}
