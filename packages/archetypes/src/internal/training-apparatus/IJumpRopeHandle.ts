import type { AutoMovieArchetypeJumpRope } from "../../gym/AutoMovieArchetypeJumpRope";

export interface IJumpRopeHandle {
  name: AutoMovieArchetypeJumpRope.Handle;
  figures: Readonly<{ handleLength: number }>;
}
