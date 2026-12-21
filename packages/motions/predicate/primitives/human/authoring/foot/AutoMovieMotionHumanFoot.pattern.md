# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pattern

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each authored window receives its lead or following foot and the specified shoulder-width offsets. The compiler resolves the entered sole frames.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanFoot.pattern` maps each window and cyclic pattern tuple into a `proportional` heading-frame footfall record using `(lead === "right" ? 2 : -2) * lateral` and `2 * forward` shoulder-half-width shares plus `{ stature: props.clearance }`, leaving sole placement and swing clearance to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"pattern lays a lead footfall for Base.footwork that lifts according to clearance while keeping the trail foot planted"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.test.ts` plays `AutoMovieMotionHumanFoot.pattern` inside `Base.footwork` through `AutoMovieCompiler.motion.prepare` and verifies lead clearance and planted trail foot.
