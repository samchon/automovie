/** Choices that a font file leaves to its user. */
export interface ITrueTypeOptions {
  /** Wanted languages of names as BCP 47 tags, the best first. */
  readonly languages?: readonly string[];

  /** The characters that will be set, in any order. Absent, the whole font is read. */
  readonly characters?: string;

  /** OpenType tag of the script whose kerning applies, such as "latn". */
  readonly script?: string;

  /** OpenType tag of the language system within the script, such as "KOR ". */
  readonly language?: string;

  /**
   * Maximum number of expanded kerning pairs kept by `decode`, a positive safe integer.
   * Defaults to 65,536; pairs past this limit are omitted with a finding.
   */
  readonly maxKerningPairs?: number;
}
