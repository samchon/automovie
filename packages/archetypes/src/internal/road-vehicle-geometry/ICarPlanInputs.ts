import type { ICarDraw } from "./ICarDraw";
import type { ICarShell } from "./ICarShell";
import type { ICarWheelFacts } from "./ICarWheelFacts";

/** Admitted scalar axes, resolved shell planes and existing wheel facts. */
export type ICarPlanInputs = ICarDraw["d"] & ICarShell & ICarWheelFacts & {
  readonly side: number;
  readonly d: ICarDraw["d"];
  readonly kind: ICarDraw["kind"];
  readonly top: number;
  readonly window: number;
};
