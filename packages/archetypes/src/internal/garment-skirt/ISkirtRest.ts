import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";

/** Force balance for a single frozen set of support constraints. */
export interface ISkirtRest {
  readonly type: "rest";
  readonly reaction: number;
  readonly contactReaction: number;
  readonly speed: number;
  readonly steps: number;
  readonly balance: Skirt.IBalance;
}
