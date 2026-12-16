---
name: compiler
description: Turns nested motion commands into a reusable plan while preserving observable behavior.
---

# Motion compiler

## Expose the decision

Start at the caller. If it fits two paths before selecting one, move the choice and both path declarations into the plan. Otherwise even a perfect optimizer pays for both fits.

Use one discriminated command tree across entities. Keep domain equations in the operation. Declare its inputs, outputs, frame, clock, active interval and effects so the compiler can reason about it without executing it.

Compile the shared definition once with `AutoMovieMotionCompiler.compile`. Select the output each call needs, then bind the plan per scene. For a human composition, reuse the function from `AutoMovieMotionCompiler.human` and supply the actual entry on each occurrence.

## Derive the execution order

1. Validate references and cycles across the declaration before reading live inputs. Report independent errors in source order.
2. Follow each requested output through nested calls to the writes it observes. Include required checks and events. A low-weight layer can still own a release.
3. Delay branch-specific arguments until selection. Share a pure result only across equivalent inputs in the same frame, time and scope. Each call retains its own clock and events.
4. Bind fixed inputs once. Share segment lookups only while their boundaries agree. Preserve the order and number of live observations.

For a repeated curve, prepare coefficients once per distinct shape and duration. Map each occurrence to local time. Keep displacement and event identity specific to that occurrence.

## Reuse a plan after an edit

Record what the selected path actually read. During final placement, recheck those dependencies in order. A stable reader can return a moved target.

Invalidate changed results and their dependents. Publish only a successful revision. A refusal or an older call returning late must leave the latest accepted plan intact.

Compare with fresh preparation. Count fits through the original caller. An unused path should cost zero fits, and selecting it must restore the work. [Check playback and cost](../verification/SKILL.md).
