/** A statement of a pattern that the cloth cannot have, so that it can be left out by itself. */
export class CutFault extends RangeError {
  /** The fold, overlay, seam or closure as it was given to be sewn. */
  public readonly statement: object;

  public constructor(statement: object, message: string) {
    super(message);
    this.statement = statement;
  }

  /** Do what one statement asks, and name it where that is out of range. */
  public static of<T>(statement: object, run: () => T): T {
    try {
      return run();
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      throw new CutFault(statement, error.message);
    }
  }
}
