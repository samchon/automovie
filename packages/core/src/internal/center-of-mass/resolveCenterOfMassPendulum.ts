import { CENTER_OF_MASS_PENDULUM } from "./CENTER_OF_MASS_PENDULUM";

export function resolveCenterOfMassPendulum(
  hipHeight: number,
): number {
  return (
    CENTER_OF_MASS_PENDULUM * hipHeight
  );
}
