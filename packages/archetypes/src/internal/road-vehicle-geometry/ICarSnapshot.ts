import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { ICarDraw } from "./ICarDraw";
import type { ICarShell } from "./ICarShell";
import type { ICarWheelFacts } from "./ICarWheelFacts";
import type { CarPlanBinding } from "./CarPlanBinding";

/** Private immutable facts retained for one successfully read car edit. */
export interface ICarSnapshot extends ICarWheelFacts {
  /** Admitted fields, provenance and selected dimensions. */
  car: ICarDraw;
  /** Scalar planes shared by selected doors and later body publication. */
  shell?: ICarShell;
  /** Rebind before reading so an edit cannot extend a preceding view. */
  plan?: CarPlanBinding;
  /** Private, replacement-only source records already captured in the current plan. */
  bound?: Pick<ICarDraw, "d"> & ICarWheelFacts;
  /** Private reductions of the admitted model. No published model is retained. */
  mass?: {
    readonly properties: AutoMovieArchetypeMass.IProperties;
    readonly masses: Readonly<Record<string, number>>;
  };
}
