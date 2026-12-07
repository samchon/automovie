import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieVehicle,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";

/**
 * The road load's deceleration at a speed: `g · rolling + drag · v²` while the
 * vehicle moves (SAE J1263's coast-down model), none at rest or without a
 * stated load.
 */
export function prepareLoad<Link extends string>(
  vehicle: IAutoMovieVehicleAckermann<Link>,
): (speed: number) => number {
  const resistance: IAutoMovieVehicle.IResistance | undefined =
    vehicle.resistance;
  if (resistance === undefined) return (): number => 0;
  // The rolling part is the same at every speed.
  const rolling: number = AutoMovieEngineGravity.STANDARD * resistance.rolling;
  return (speed: number): number =>
    speed === 0 ? 0 : rolling + resistance.drag * speed * speed;
}
