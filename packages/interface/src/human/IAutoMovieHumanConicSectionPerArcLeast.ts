/** One least shoulder per arc, in the order of the shoulders. */
export interface IAutoMovieHumanConicSectionPerArcLeast {
  type: "perArc";
  shoulders: readonly number[];
  shoulder?: never;
}
