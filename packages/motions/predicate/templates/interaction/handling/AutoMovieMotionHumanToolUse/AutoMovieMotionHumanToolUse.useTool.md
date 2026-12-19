# src/templates/interaction/handling/AutoMovieMotionHumanToolUse.ts#AutoMovieMotionHumanToolUse.useTool

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held tool's face contact, repeated work cycles and return using a custody tool, a sided holding arm and custody carry operands, with a clock that times the approach, cycles and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/tool-use/useHumanTool.ts#useHumanTool`, which resolves the relative work point through `resolveRelativeHumanReferencePoint`, declares the clock and arm through `declareHumanToolClock`/`declareHumanToolArm` (authored stroke data) and binds them to the precompiled `TOOL_USE` template. The Motion compiler solves the arm, grip, contact and cycle timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanToolUse.useTool` keeps its promise: Motion template. It composes a held tool's face contact, repeated work cycles and return using a custody tool, a sided holding arm and custody carry operands, with a clock that times the approach, cycles and recovery. The namespace SDK cases in `packages/motions/src/executable/cases/feature/toolFeatures.ts` (tool-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
