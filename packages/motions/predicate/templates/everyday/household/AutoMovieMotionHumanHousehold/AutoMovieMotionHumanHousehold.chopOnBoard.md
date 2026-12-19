# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.chopOnBoard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held kitchen knife's single downward-and-forward stroke through authored board-frame raised, cut and clear poses as a custodyMove path, decisive at `cut`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/held-surface-actions/prepareHumanBoardChop.ts#prepareHumanBoardChop`, which constructs only literal pose records and the custodyMove operand bound to the precompiled `BOARD_CHOP` template. The Motion compiler solves the knife, grip and arm motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHousehold.chopOnBoard: Motion template. It composes a held kitchen knife's single downward-and-forward stroke through authored board-frame raised, cut and clear poses as a custodyMove path, decisive at `cut`. The concrete case `household-chop-on-board` in `packages/motions/src/executable/cases/feature/householdFeatures.ts` exercises `AutoMovieMotionHumanHousehold.chopOnBoard` through the public motion composition.
