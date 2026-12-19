# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.chopOnBoard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held kitchen knife's single downward-and-forward stroke through authored board-frame raised, cut and clear poses as a custodyMove path, decisive at `cut`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/held-surface-actions/prepareHumanBoardChop.ts#prepareHumanBoardChop`, which constructs only literal pose records and the custodyMove operand bound to the precompiled `BOARD_CHOP` template. The Motion compiler solves the knife, grip and arm motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHousehold.chopOnBoard: Motion template. It composes a held kitchen knife's single downward-and-forward stroke through authored board-frame raised, cut and clear poses as a custodyMove path, decisive at `cut`. The feature case `household-chop-on-board` in `packages/motions/src/executable/cases/feature/householdFeatures.ts` has an average performer stand 0.3 seconds, pick up a 0.28 m slim knife laid level on the bench beside the right hand by its `grip`, and play `chopOnBoard` with the right hand over a board at (-0.12, 0.87, 0.22) m. It requires `raised` to come no later than `cut`, the knife's `grip` site to go down from `raised` to `cut` by more than the film's refinement tolerance, and the right hand to grip the knife at `cut` and at the end of the film.
