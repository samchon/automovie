/**
 * The nonuniform first-derivative weights at one knot: of the knots from
 * `start`, in order.
 */
export interface IStencil {
  start: number;
  weights: readonly number[];
}
