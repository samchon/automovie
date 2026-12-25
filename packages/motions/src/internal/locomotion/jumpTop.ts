/** Seconds until `air` for a jump off both feet with the usual times. */
export function jumpTop(flight: number): number {
  return jumpTop.STILL + jumpTop.SINKS + jumpTop.PUSHES + flight / 2;
}
export namespace jumpTop {
  export const STILL: number = 0.3;
  export const SINKS: number = 0.45;
  export const PUSHES: number = 0.3;
}
