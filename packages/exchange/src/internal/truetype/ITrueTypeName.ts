/** One name that a font states about itself. */
export interface ITrueTypeName {
  /** Name ID of the format, such as 1 for the family and 16 for the typographic family. */
  readonly id: number;

  /** BCP 47 tag of its language, or "und" where the record states none. */
  readonly language: string;

  /** The text. */
  readonly text: string;
}
