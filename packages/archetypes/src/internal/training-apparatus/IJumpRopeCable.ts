import type { AutoMovieArchetypeJumpRope } from "../../gym/AutoMovieArchetypeJumpRope";
import type { JumpRopeFigures } from "./JumpRopeFigures";

export interface IJumpRopeCable {
  name: AutoMovieArchetypeJumpRope.Cable | undefined;
  figures: JumpRopeFigures;
}
