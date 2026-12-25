// Keep the six original path permutations and the 2+2 diagonal. As in
// libigl marching_tets, only the four signs determine the section.
/**
 * @reference [libigl](https://github.com/libigl/libigl): the section of a tetrahedron
 * by its signs
 */
export const METABALL_TETRAHEDRA: [number, number, number, number][] = [
  [0, 1, 3, 7],
  [0, 1, 5, 7],
  [0, 2, 3, 7],
  [0, 2, 6, 7],
  [0, 4, 5, 7],
  [0, 4, 6, 7],
];
