/** Each tetrahedron face's three vertices, then the vertex opposite it. */
export const HULL_SEGMENT_TETRAHEDRON_FACES: readonly (readonly [
  number,
  number,
  number,
  number,
])[] = [
  [0, 1, 2, 3],
  [0, 2, 3, 1],
  [0, 3, 1, 2],
  [1, 3, 2, 0],
];
