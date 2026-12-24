/** One state of an entry that stays readable until it is released. */
export interface ISourcePin {
  readonly entry: string;
  release(): void;
}
