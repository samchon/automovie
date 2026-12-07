import { velocity as fieldVelocity } from "../engineConicArcField/velocity";
import { weight } from "../engineConicArcField/weight";
import { NUMBER } from "../engineConicFieldJet/NUMBER";

/** Native speed, in source length per unit parameter. */
export function speed(a: number, b: number, r: number, t: number): number {
  const velocity: readonly [number, number] =
    fieldVelocity(
      NUMBER,
      a,
      b,
      weight(
        NUMBER,
        r,
      ),
      t,
    );
  return Math.hypot(...velocity);
}
