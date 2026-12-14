/**
 * The Dormand-Prince 5(4) pair's nodes, its stages' coefficients (the last
 * row its fifth-order weights, so the last stage is the next step's first)
 * and the difference of its fifth- and fourth-order weights, the step's error
 * estimate (Dormand and Prince 1980, J Comput Appl Math 6:19-26), each read
 * digit by digit from Hairer and Wanner's DOPRI5 code, its subroutine
 * CDOPRI's `c`, `a` and `e`, as the MESA project's port
 * `num/private/mod_dopri5.f` carries it
 * (https://mesastar.org/mesa/num/private/mod_dopri5.f.gcov.html); the
 * coefficients that code leaves out (`a72`, `e2`) are zero.
 */
export const DORMAND_PRINCE_NODES: readonly number[] = [
  0,
  1 / 5,
  3 / 10,
  4 / 5,
  8 / 9,
  1,
  1,
];
