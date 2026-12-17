/**
 * Sixteen unit directions on a Fibonacci lattice of the sphere, each turned
 * half a step in longitude so that no direction lies in a coordinate plane.
 *
 * The generalized winding number of a point is the mean signed crossing
 * count of its rays over all directions, since a triangle's signed solid angle
 * measures the directions whose rays cross it (Jacobson, Kavan and
 * Sorkine-Hornung 2013). Equal weights on these nearly uniform directions
 * estimate that mean. The estimate is exact wherever every direction gives
 * the same count, as over closed skin, and an opening in the skin moves it by
 * 1/16 for each direction that passes through the opening.
 */
export const GARMENT_WINDING_DIRECTIONS: readonly (readonly number[])[] = Array.from(
  { length: 16 },
  (_: unknown, i: number): number[] => {
    const z: number = 1 - (2 * i + 1) / 16;
    const r: number = Math.sqrt(1 - z * z);
    const longitude: number = (i + 0.5) * Math.PI * (3 - Math.sqrt(5));
    return [r * Math.cos(longitude), r * Math.sin(longitude), z];
  },
);
