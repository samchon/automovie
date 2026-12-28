/** A movement of the coordinates of a rig, of which only what the ties read is asked. */
export interface ITieMovement {
  /** Whether a coordinate has more than one value within the interval that is looked at. */
  moves(coordinate: number): boolean;

  /** The value of a coordinate at a second. */
  read(coordinate: number, second: number): number;
}
