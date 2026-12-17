/** Why a piece cannot stand where it is. */
export interface IFurnishFault {
  /** Whose statement the finding names: `relation` or `clear.<name>`. */
  readonly part: string;

  /** How deep it meets the other, metres, and negative past a wall. */
  readonly value: number;

  /** What meets what, by name. */
  readonly reason: string;
}
