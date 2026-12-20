import type { AutoMovieHumanSide as Side } from "@automovie/interface";

export interface IEnteredHands {
  readonly left: ReadonlySet<string>;
  readonly right: ReadonlySet<string>;
  readonly bearing: ReadonlySet<Side>;
}
