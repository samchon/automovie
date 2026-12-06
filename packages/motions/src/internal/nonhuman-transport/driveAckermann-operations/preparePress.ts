import type { IAutoMovieVehicle } from "@automovie/interface";

/**
 * A pedal's value for the acceleration it answers: in proportion up to full,
 * or its hold while the vehicle stands still.
 */
export function preparePress<Link extends string>(
  pedal: IAutoMovieVehicle.IPedal<Link>,
): (acceleration: number, standing: boolean) => number {
  return (acceleration: number, standing: boolean): number => {
    if (standing) return pedal.hold ?? 0;
    return (
      pedal.travel * Math.min(1, Math.max(0, acceleration / pedal.acceleration))
    );
  };
}
