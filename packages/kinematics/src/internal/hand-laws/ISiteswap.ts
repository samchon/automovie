import type { AutoMovieHumanSide } from "@automovie/interface";

/** The timetable of a juggled pattern, in seconds from its first throw. Props are counted in first-release order. */
export interface ISiteswap {
  readonly throws: readonly {
    readonly prop: number;
    readonly from: AutoMovieHumanSide;
    readonly to: AutoMovieHumanSide;
    readonly release: number;
    /** When the prop is, or would have been, back in a hand. */
    readonly arrival: number;
    /** Whether the hand takes it then. */
    readonly caught: boolean;
  }[];
  readonly holds: readonly {
    readonly prop: number;
    readonly side: AutoMovieHumanSide;
    /** Null for a prop that the hand had before the first throw. */
    readonly start: number | null;
    /** Null for a prop that the hand keeps after the last throw. */
    readonly end: number | null;
  }[];
}
