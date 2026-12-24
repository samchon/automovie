/** Reserves of a movement and what stands at their borders. */
export interface IMassReserves {
  /** Least distance from tipping in each phase, metres, infinite in a flight. */
  readonly reserves: Float64Array;

  /** Relations at whose border the load presses somewhere. */
  readonly held: Int32Array;
}
