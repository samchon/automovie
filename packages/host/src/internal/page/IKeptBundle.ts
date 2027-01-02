/** The verified program that a build or a kept record gave. */
export interface IKeptBundle {
  readonly script: string;
  readonly identity: string;
  /** The full paths of the files that the record was made from. */
  readonly files: readonly string[];
  /** Whether the recorded inputs can still be verified for this program. */
  verify(): boolean;
}
