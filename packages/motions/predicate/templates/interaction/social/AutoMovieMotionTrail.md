# src/templates/interaction/social/AutoMovieMotionTrail.ts#AutoMovieMotionTrail.trail

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionTrail.ts` retains the input order and wraps bare coordinates as links. Each follower gets one `Posture.layOver` from `begin` through the shared finish, with a `lag` reference to its immediate predecessor. Per-link `delay` and `factor` override the chain settings independently, including explicit zero values. `ramp` passes through unchanged. `null` leaves the chain open. The compiler samples predecessor motion, applies the ramp and stops the additions together at a cut.

`AutoMovieMotionTrail.test.ts` checks the lag additions and plays `factor`, `ramp`, per-link `delay` and `factor`, a finite `lasts` and a three-link chain. `AutoMovieMotionTrail.manner.test.ts` varies the duration through `checkVaried` (both seeds, fresh replay, two table rows) and checks trailing lag and settling.

The open-ended play has no end instant. The finite plays check the arm and tip at both boundaries. Four three-link plays cross factors 0.3 and 0.8 with ramps of 0 and 0.2 s. The lift must equal its rest value plus the scaled change from the current to the delayed turn, with half the effect at the ramp midpoint. At 1.15 s the bend must follow the measured lift 0.25 s earlier at half the chain factor.

Earlier CI passed all 5 cases in the two cited Motions test files. Those results predate the current test changes.

`assertMovingCut` compares both sides of the cut at 0.6 s for 0.45 and 0.5 m bars. The pose joins, each rate matches the one-sided change of its coordinate, and the event order and active contacts agree with the clock. The trailing bend returns to rest by 0.8 s while the independent lift finishes at 1 s. The planned end remains 1.5 s. All eight cases in the two files passed in the earlier run.

The links delegate lag and ramp evaluation to the compiler. No run on the current shared act implementation establishes the predecessor order at a moving cut. Motions needs the delayed joint values and one-sided rates against each preceding link, including explicit zero overrides and an open chain.

The coordinate used as one lag’s destination becomes the next lag’s source in a single traversal. For each resulting link compare the tip in its parent frame with its original link length as the reference for the 0.5% position and size limits. Compare the shortest full rotation within 0.5°. Independently check delay, factor, ramp and rate for each predecessor pair.

`trail` accepts staged delay, factor and ramp. `sharedNumber` retains existing bindings, including the ones supplied for the two axes in `Attention.attend`. `Posture.layOver` takes each link’s explicit override or the common `@Trail/delay` and `@Trail/factor`, and all links use `@Trail/ramp`. Motions still needs playback with both carrier axes, a middle override and a cut during the ramp.

- satisfied: false
