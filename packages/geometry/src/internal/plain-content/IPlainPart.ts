/** An object within an encoded value and how the bytes hold it. */
export interface IPlainPart {
  readonly item: object;

  /** The digest that stands for it, or null where it is written in full. */
  readonly digest: string | null;

  /** Where its bytes begin and end. */
  readonly start: number;
  readonly end: number;

  /** Index of the first part that lies in it, which is its own where none does. */
  readonly first: number;
}
