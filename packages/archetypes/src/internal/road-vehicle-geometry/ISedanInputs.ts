import type { ICarDraw } from "./ICarDraw";
import type { ICarShell } from "./ICarShell";
import type { ICarWheelFacts } from "./ICarWheelFacts";

/** Admitted scalar axes, resolved shell planes and existing wheel facts. */
export type ISedanInputs = ICarDraw["d"] & ICarShell & ICarWheelFacts & {
  readonly side: number;
  readonly d: ICarDraw["d"];
  readonly kind: "sedan";
  readonly top: number;
  readonly window: number;
};
