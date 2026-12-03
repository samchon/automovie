/**
 * A required loft reading failed its explicit numeric or derivative admission.
 *
 * Surface publication can refuse this reading with null while direct queries
 * still throw. Structural source/binding failures and exceptions from actual
 * callbacks use their original errors and must not be converted to this type.
 */
export class AutoMovieEngineLoftAdmissionError extends Error {
  /**
   * Keep the numeric producer's diagnostic and identify the narrow recovery
   * type.
   */
  public constructor(message: string) {
    super(message);
    this.name = "AutoMovieLoftAdmissionError";
  }

  /**
   * Refuse a loft's numeric source.
   *
   * @param message The producer's diagnostic.
   * @returns Never: the refusal is thrown.
   */
  public static refuse(message: string): never {
    throw new AutoMovieEngineLoftAdmissionError(message);
  }
}
