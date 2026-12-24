import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";

/** Where each limb stands: its side, the sign of that side along `X`, and its end. */
export const QUADRUPED_LIMB_PLACES = {
  leftFore: { side: "left", across: 1, end: "fore" },
  rightFore: { side: "right", across: -1, end: "fore" },
  leftHind: { side: "left", across: 1, end: "hind" },
  rightHind: { side: "right", across: -1, end: "hind" },
} as const satisfies Readonly<Record<
  AutoMovieArchetypeQuadrupedBody.Limb,
  Readonly<{ side: "left" | "right"; across: 1 | -1; end: "fore" | "hind" }>
>>;
