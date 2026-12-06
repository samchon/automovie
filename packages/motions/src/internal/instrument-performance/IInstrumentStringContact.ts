/** A string's signed offsets along its own +X, in metres. */
export interface IInstrumentStringContact {
  /** The offset at which the named fret stops the string. */
  stop(fret: number): number;

  /** The offset of the sounding point over the soundboard. */
  sound(): number;
}
