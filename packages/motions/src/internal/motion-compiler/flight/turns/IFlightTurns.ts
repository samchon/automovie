/** The turns a flight makes, with every count a finite number. */
export interface IFlightTurns {
  /** Signed somersaults about the lateral or sagittal axis. */
  readonly somersaults: number;

  /** Signed twists about the long axis. */
  readonly twists: number;

  /** The axis somersaulted about. */
  readonly axis: "transverse" | "sagittal";
}
