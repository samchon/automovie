import type { AutoMovieArchetypeSled } from "../../gym/AutoMovieArchetypeSled";

export interface ISledModel {
  name: AutoMovieArchetypeSled.Model;
  figures: Readonly<Record<"length" | "width" | "height" | "mass", number>>;
}
