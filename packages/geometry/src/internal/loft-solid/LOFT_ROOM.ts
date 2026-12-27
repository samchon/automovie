/**
 * Radius, in cells, of the least ball that holds a corner of the cells wherever it lies:
 * half the diagonal of one. A gap or a wall that such a ball fits into is met by a corner
 * everywhere. It does not follow that a mesh keeps the gap: its cells also differ in size,
 * and each holds a few vertices only.
 *
 * @reference [Stelldinger, Latecki and Siqueira 2007](https://doi.org/10.1109/TPAMI.2007.250604):
 * the same bound for the topology of a body on an even grid, proven for the reconstructions of that paper and not for dual contouring.
 */
export const LOFT_ROOM: number = Math.sqrt(3) / 2;
