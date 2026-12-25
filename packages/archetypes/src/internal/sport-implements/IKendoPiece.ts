import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** What the parts of one piece of kendo armour bring to its model. */
export type IKendoPiece<Affordance extends string, Dimension extends string> = Pick<
  IAutoMovieModelDeclaration<Affordance, Dimension>,
  "parts" | "repeats" | "connections" | "fits" | "joints" | "sites" | "relations" | "rig"
>;
