/**
 * A pair of a fore and a hind whose touchdowns differ by less than this many
 * strides lands together, and the two feet of a pair whose touchdowns are
 * within this many strides of half a stride apart are evenly spaced. Every
 * measured table sits far from the boundary: the camel, deer and ox walks'
 * fore pairs are within 0.011 of half a stride and their diagonal and lateral
 * neighbours more than 0.1 apart, while the horse's canter and gallop leads
 * are at least 0.23 from half and its trot's diagonals coincide exactly.
 */
export const LEGGED_TOGETHER: number = 0.1;
