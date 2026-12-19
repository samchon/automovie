# src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.workHeld

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held tool's squeeze, hold and release of one joint, with an optional approach move to an authored working pose and a `handDriveHeld` operand over the squeeze/actuated/release/end instants, decisive at `actuated`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/held-prop/prepareHeldToolWorkAction.ts#prepareHeldToolWorkAction`, which builds fixed phase lengths, a custody carry or custody move path declaration and a `handDriveHeld` operand bound to the precompiled `HELD_TOOL_WORK` template. The Motion compiler solves the tool placement, digit travel and joint motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHeldTool.workHeld: Motion template. It composes a held tool's squeeze, hold and release of one joint, with an optional approach move to an authored working pose and a `handDriveHeld` operand over the squeeze/actuated/release/end instants, decisive at `actuated`. The concrete case `handling-work-held-lever` in `packages/motions/src/executable/cases/feature/workHeldFeatures.ts` exercises `AutoMovieMotionHumanHeldTool.workHeld` through the public motion composition.
