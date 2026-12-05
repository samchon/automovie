/**
 * A support event: a hoof leaving or meeting the floor.
 */
export interface IEquineStanceRowsEvent {
  /**
   * The instant's label.
   */
  label: string;

  /**
   * Whether it falls in the entry; otherwise in the exit.
   */
  entry: boolean;

  /**
   * Its fraction of that phase's time, measured from the phase's start for an
   * entry or a forward exit and from its end for a played-back exit.
   */
  time: number;
}
