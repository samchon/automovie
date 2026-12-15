# Refusals

## Read the result

<!-- @reference `AutoMovieMotionHumanPerformance.prepare` in `@automovie/motions`; `IAutoMovieResult` and `IAutoMovieMotionError` in `@automovie/interface`. -->

Call `AutoMovieMotionHumanPerformance.prepare`. Fix structural exceptions such as duplicate IDs at their source. On either result branch, read `value` and any `warnings`. On failure, inspect every `errors` entry. Use partial playback only for diagnosis. It can omit actions or events.

Locate red error and amber warning markers with the [draft overlay](../../video/rendering/preview.md#preview-the-cut).

## Motion preflight

<!-- @reference AutoMovieMotionHumanPerformance.prepare and automovie doctor. -->

Before review captures, check the [registered subjects](../../development/modules.md#shots-and-films) with `pnpm exec automovie doctor` from the production root. Require a successful frame-zero check and `performance.errors.length === 0` for every prepared performance.

Follow `causedBy` to the first dropped action. Repair the root and independent refusals together, then prepare the whole passage again. Verify that every intended action and event plays.

## Repairing the named axis

Trace the named axis to the input or preceding exit pose, support or custody. Choose a repair that preserves the beat within any reported `feasible` range or `fix` value. For infeasible force, use a studied force or return the outcome to the screenplay.

Adjust entry posture, timing, carrier or command. Never widen spacing or stiffen contact solely to silence a diagnostic. Keep unresolved refusals visible.

Errors always block acceptance. Judge warnings on the draft overlay and delivery frames under [motion judgment](../judgment.md#findings).

## When no repair holds

For a feasible beat that installed templates leave open, [compose the interval from public commands](../laws/declaring.md). Return an infeasible beat to the [screenplay owner](../../story/correction/repair.md#upstream-defects).

Before reporting a package defect, verify that the staged entry support, held grips, reach distances and body-derived target heights are physically feasible for the performer's body. Report a package defect when documented use fails or its refusal gives no repairable axis. Include the composition and refusal or observed failure. Keep the case visible for repair at the package owner and continue independent work.
