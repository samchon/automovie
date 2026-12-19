# src/templates/interaction/handling/AutoMovieMotionHumanToolUse.ts#AutoMovieMotionHumanToolUse.useTool

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held tool's face contact, repeated work cycles and return using a custody tool, a sided holding arm and custody carry operands, with a clock that times the approach, cycles and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/tool-use/useHumanTool.ts#useHumanTool`, which resolves the relative work point through `resolveRelativeHumanReferencePoint`, declares the clock and arm through `declareHumanToolClock`/`declareHumanToolArm` (authored stroke data) and binds them to the precompiled `TOOL_USE` template. The Motion compiler solves the arm, grip, contact and cycle timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanToolUse.useTool: Motion template. It composes a held tool's face contact, repeated work cycles and return using a custody tool, a sided holding arm and custody carry operands, with a clock that times the approach, cycles and recovery. The concrete case `tool-hammer` in `packages/motions/src/executable/cases/feature/toolFeatures.ts` exercises `AutoMovieMotionHumanToolUse.useTool` through the public motion composition.
