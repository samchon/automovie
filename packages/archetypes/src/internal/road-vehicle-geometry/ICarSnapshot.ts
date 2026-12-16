import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { ICarDraw } from "./ICarDraw";
import type { ICarWheelFacts } from "./ICarWheelFacts";

/** Private immutable facts retained for one successfully read car edit. */
export interface ICarSnapshot extends ICarWheelFacts {
  /** Admitted fields, provenance and selected dimensions. */
  car: ICarDraw;
  /** Private reductions of the admitted model. No published model is retained. */
  mass?: {
    readonly properties: AutoMovieArchetypeMass.IProperties;
    readonly masses: Readonly<Record<string, number>>;
  };
}
