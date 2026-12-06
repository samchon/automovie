import type { AutoMovieArchetypeJumpRope } from "../../gym/AutoMovieArchetypeJumpRope";

export interface IJumpRopeCable {
  name: AutoMovieArchetypeJumpRope.Cable;
  figures: Readonly<{ length: number }>;
}
