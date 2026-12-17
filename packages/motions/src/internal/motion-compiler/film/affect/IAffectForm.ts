import type { IAffectPulse } from "./IAffectPulse";
import type { IAffectShape } from "./IAffectShape";

/** A display's lengths, seconds, and its pulses. */
export interface IAffectForm {
  /** Its own length. */
  readonly length: number;

  /** The length it must exceed to fit. */
  readonly least: number;

  /** Its pulses at a length. */
  readonly pulses: (shape: IAffectShape) => readonly IAffectPulse[];
}
