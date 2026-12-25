/**
 * Length of a mesh cell on a surface of a radius, millimetres.
 *
 * Derived: a chord `s` of a circle of radius `R` leaves it by `s * s / (8 R)`.
 *
 * @param radius The smallest radius of the form that has to be seen.
 * @param accuracy Greatest distance between the mesh and the form.
 */
export function humanMouthCell(radius: number, accuracy: number): number {
  return Math.sqrt(8 * radius * accuracy);
}
