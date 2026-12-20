/** The issuing database verifies this handle by identity on every read. */
export interface ISourcePin {
  readonly entry: string;
  release(): void;
}
