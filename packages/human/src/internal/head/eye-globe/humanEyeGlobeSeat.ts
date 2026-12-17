import { humanEyeGlobeAnterior } from "./humanEyeGlobeAnterior";
import { humanEyeGlobeDimensions } from "./humanEyeGlobeDimensions";

/**
 * Axial shift that seats the globe's anterior surface on an eye sphere
 * about the frame centre.
 *
 * Both surfaces are functions of the distance `rho` from the gaze axis:
 * the sphere `x_s(rho) = sqrt(R^2 - rho^2)`, and the globe's
 * {@link anterior} surface `x_g(rho)`. The least-squares shift of `x_g`
 * onto `x_s`, weighting each `rho` by the ring area `rho d rho` it stands
 * for, is the weighted mean of `x_s - x_g`. The band runs from the axis
 * to 10 mm, the horizontal reach of an adult eye opening on the globe,
 * capped below both radii.
 *
 * @param radius Eye sphere radius, millimetres
 * @returns Shift along the gaze in millimetres from the sphere's centre to
 *   the globe's centre
 */
export function humanEyeGlobeSeat(radius: number): number {
  const reach: number = Math.min(
    10,
    0.95 * radius,
    0.95 * humanEyeGlobeDimensions.radial,
  );
  let sum: number = 0;
  let weight: number = 0;
  for (let i: number = 0; i < 100; ++i) {
    const rho: number = ((i + 0.5) / 100) * reach;
    // The band stays below the radial semi-axis, so the surface stands.
    sum +=
      rho * (Math.sqrt(radius ** 2 - rho ** 2) -
      humanEyeGlobeAnterior(rho)!);
    weight += rho;
  }
  return sum / weight;
}
