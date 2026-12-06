import { PHYSICAL_STANCE_BALANCE_LOAD_SECONDS } from "./PHYSICAL_STANCE_BALANCE_LOAD_SECONDS";

export function preparePhysicalStanceSeatLowPass(
  dt: number,
): (previous: number, measured: number) => number {
  const weight: number = Math.min(
    1,
    dt / PHYSICAL_STANCE_BALANCE_LOAD_SECONDS,
  );
  return (previous: number, measured: number): number =>
    previous + (measured - previous) * weight;
}
