import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";

/** How a bag is made, and in which colors. */
export interface IBagMade extends AutoMovieArchetypeBag.IBuild {
  colors: Readonly<Record<AutoMovieArchetypeBag.Colored, string>>;
}
