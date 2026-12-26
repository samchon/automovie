import type { ISolidUnit } from "../staging-reporting/ISolidUnit";

/** One link's first unit in declaration order and all its constituent units. */
export interface IIndexedLink {
  readonly index: number;
  readonly parts: ISolidUnit[];
}
