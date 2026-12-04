import { dimensions } from "./dimensions";
import { anterior } from "./anterior";

export function seat(radius: number): number {
  const reach: number = Math.min(10, 0.95 * radius, 0.95 * dimensions.radial);
  let sum: number = 0;
  let weight: number = 0;
  for (let i: number = 0; i < 100; ++i) {
    const rho: number = ((i + 0.5) / 100) * reach;
    // The band stays below the radial semi-axis, so the surface stands.
    sum += rho * (Math.sqrt(radius ** 2 - rho ** 2) - anterior(rho)!);
    weight += rho;
  }
  return sum / weight;
}
