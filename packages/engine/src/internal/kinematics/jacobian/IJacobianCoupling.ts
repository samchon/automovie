export interface IJacobianCoupling {
  /** Index of the driven joint among the variables. */
  driven: number;

  /** Index of the independent driver among the variables. */
  driver: number;

  /** Driven degrees per driver degree. */
  ratio: number;
}
