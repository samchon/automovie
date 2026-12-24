/**
 * A part of a file that cannot be used as it stands.
 *
 * `takePart` turns it into a finding and goes on. Where no reader takes it, nothing
 * can be read from the file, and it refuses the read as any other error does.
 */
export class ImportFault extends Error {
  /** Place of the part in the file. */
  public readonly path: string;

  /** What is wrong with it, in whole sentences. */
  public readonly reason: string;

  public constructor(path: string, reason: string) {
    super(`${path}: ${reason}`);
    this.name = "ImportFault";
    this.path = path;
    this.reason = reason;
  }
}
