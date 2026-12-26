/**
 * Radius, in cells, of the least ball that holds a corner of the cells wherever it lies:
 * half the diagonal of one. A gap or a wall that such a ball fits into is met by a corner
 * everywhere, and a round of that radius keeps its form on the cells.
 *
 * @reference [Stelldinger, Latecki and Siqueira 2007](https://doi.org/10.1109/TPAMI.2007.250604):
 * a body whose rounds and rooms are wider than half the diagonal of a cell keeps its topology on the grid.
 */
export const LOFT_ROOM: number = Math.sqrt(3) / 2;
