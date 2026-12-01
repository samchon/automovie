/*
 * The measurements of cart grips, couplings and rider supports.
 */
export namespace createCartMeasures {
  /** The driving lines' rest shape, the shape of `REST`. */
  export interface IRest {
    /**
     * The height above the seat that each line's held run is laid toward,
     * metres.
     */
    elbow: number;
  }
}
