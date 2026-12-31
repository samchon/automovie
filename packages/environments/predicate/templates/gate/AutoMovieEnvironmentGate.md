# src/templates/gate/AutoMovieEnvironmentGate.ts#AutoMovieEnvironmentGate.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareGate.ts`, which uses only public `Space.compose`. Every threshold is placed once with its authored frame and use. One control limit under the space's id lists the thresholds with the stated `maxActive`. A single use is the member `[name]`, and a use with keyed copies gives one member `[name, key]` per copy. Each member carries its control and active interval unchanged.

The template counts nothing. `collectSpaceControlLimits.ts` in the compiler puts each limit under the path of its space, including the key of a repeated one and the contents of a replaced key. `exclusiveControls.ts` in Kinematics reads each played control once and compares how many are active with the limit. At the limit it reports nothing. Above it, `evaluateSpaceControlLimits.ts` gives a `conflict` that names the active controls, the limit and the interval. It only reads the motion, which stays available.

A member whose control cannot be found gives a `reference` finding. The remaining members are still counted and the thresholds stay placed. The threshold type refuses `use.course`, because a numbered occurrence has no authored name to list. Keys come from the use itself, so adding, removing or reordering copies changes the members and the placements together.

`src/templates/gate/AutoMovieEnvironmentGate.test.ts` varies `maxActive`, `control`, `active` and the key order and reads a missing control. `reports two open thresholds from second three to four and keeps their motion` tests the excess, and `binds the active copies of a gate threshold` a limit inside a nested layout. `Gate.compose keeps the state of a keyed threshold when its sibling moves or leaves` in `src/internal/test/controlIsolation.test.ts` edits one copy while the other stands open.

The members and the comparison are both traced, so the allowed and the exceeded count follow from source. A run of these cases, independent review and CI remain to be done.

- satisfied: true
