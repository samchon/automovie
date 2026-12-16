import type { CAR_WHEEL_SPINS } from "./CAR_WHEEL_SPINS";

/** One road wheel, before the body width and wheelbase place it. */
export interface ICarWheelStation {
  /** Local wheel and hub suffix. */
  readonly name: keyof typeof CAR_WHEEL_SPINS;
  /** Left is +X. */
  readonly side: 1 | -1;
  /** Steering input riding the front suspension, absent at the rear. */
  readonly steer: "frontLeftWheel" | "frontRightWheel" | null;
}
