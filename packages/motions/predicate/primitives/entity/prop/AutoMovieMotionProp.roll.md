# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.roll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a round body released over a support plane; the compiler simulates rolling and stopping.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs a literal round shape with the authored radius, gyration and optional axis and forwards the release fields and plane unchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.roll` keeps its promise: Returns a rigid movement declaring a round body released over a support plane; the compiler simulates rolling and stopping. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
