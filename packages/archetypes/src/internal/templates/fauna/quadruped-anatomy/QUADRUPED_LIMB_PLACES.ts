import type { AutoMovieArchetypeQuadrupedBody } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedBody";

/**
 * How each limb hangs on the body, one row for a limb, which every part of the
 * body's declaration reads:
 *
 * - `side` and `across`: its side, and the sign of that side along `X`.
 * - `end`: the end of the body whose lengths, angles and shares it takes.
 * - `ahead`: its uppermost joint from the middle of the trunk's axis, as a share
 *   of that axis toward the head.
 * - `body`: the bone of the body that carries it.
 * - `blade`: the bone between the two, none where the limb hangs from the body.
 * - `folds`: the sign of the turn that folds its cannon in a swing.
 */
export const QUADRUPED_LIMB_PLACES = {
  leftFore: {
    side: "left",
    across: 1,
    end: "fore",
    ahead: 0.5,
    body: "trunk",
    blade: "leftForeScapula",
    folds: 1,
  },
  rightFore: {
    side: "right",
    across: -1,
    end: "fore",
    ahead: 0.5,
    body: "trunk",
    blade: "rightForeScapula",
    folds: 1,
  },
  leftHind: {
    side: "left",
    across: 1,
    end: "hind",
    ahead: -0.5,
    body: "hindquarters",
    blade: null,
    folds: -1,
  },
  rightHind: {
    side: "right",
    across: -1,
    end: "hind",
    ahead: -0.5,
    body: "hindquarters",
    blade: null,
    folds: -1,
  },
} as const satisfies Readonly<Record<
  AutoMovieArchetypeQuadrupedBody.Limb,
  Readonly<{
    side: "left" | "right";
    across: 1 | -1;
    end: "fore" | "hind";
    ahead: number;
    body: AutoMovieArchetypeQuadrupedBody.Bone;
    blade: AutoMovieArchetypeQuadrupedBody.Bone | null;
    folds: 1 | -1;
  }>
>>;
