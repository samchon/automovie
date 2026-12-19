# src/templates/interaction/handling/AutoMovieMotionHumanToolUse.ts#AutoMovieMotionHumanToolUse.useTool

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held tool's face contact, repeated work cycles and return using a custody tool, a sided holding arm and custody carry operands, with a clock that times the approach, cycles and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/tool-use/useHumanTool.ts#useHumanTool`, which resolves the relative work point through `resolveRelativeHumanReferencePoint`, declares the clock and arm through `declareHumanToolClock`/`declareHumanToolArm` (authored stroke data) and binds them to the precompiled `TOOL_USE` template. The Motion compiler solves the arm, grip, contact and cycle timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanToolUse.useTool: Motion template. It composes a held tool's face contact, repeated work cycles and return using a custody tool, a sided holding arm and custody carry operands, with a clock that times the approach, cycles and recovery. The feature cases `tool-hammer`, `tool-saw`, `tool-stir` and `tool-screwdriver` in `packages/motions/src/executable/cases/feature/toolFeatures.ts` have an average performer stand 0.3 s and pick up the tool by its `grip` from the bench beside the right hand, aimed face-first. The performer then works with it at a world point before the body, or, for the stir, in a pot's `inside`. The cases require the tool's `face` to meet the work within the site tolerance at `contact1` through `contact4`, and the right hand to grip the tool at `contact1`.
