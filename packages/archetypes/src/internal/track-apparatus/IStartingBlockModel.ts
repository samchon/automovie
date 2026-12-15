import type { AutoMovieArchetypeStartingBlock } from "../../sport/field/AutoMovieArchetypeStartingBlock";

export interface IStartingBlockModel {
  name: AutoMovieArchetypeStartingBlock.Model;
  figures: Readonly<Record<"rail" | "plateWidth" | "plateHeight" | "mass", number>>;
}
