/** One stop of an upright shaft. */
export interface ILiftStop {
  /** Stop name, unique in the lift. */
  id: string;

  /** Height of the sill above the lift's placement, metres. */
  height: number;
}
