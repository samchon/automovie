import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeJumpRope } from "../../../../templates/gym/AutoMovieArchetypeJumpRope";

export const JUMP_ROPE_CHOICES = {
  cable: kindsOf<AutoMovieArchetypeJumpRope.Cable>({
    "10ft": true,
    "11ft": true,
  }),
  handle: kindsOf<AutoMovieArchetypeJumpRope.Handle>({
    "SR-1": true,
    "SR-1S": true,
    "SR-1L": true,
  }),
} as const;
