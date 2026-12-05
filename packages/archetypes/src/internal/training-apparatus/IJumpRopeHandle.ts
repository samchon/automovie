import type { AutoMovieArchetypeJumpRope } from "../../gym/AutoMovieArchetypeJumpRope";
import type { JumpRopeFigures } from "./JumpRopeFigures";

export interface IJumpRopeHandle {
  name: AutoMovieArchetypeJumpRope.Handle | undefined;
  figures: JumpRopeFigures;
}
