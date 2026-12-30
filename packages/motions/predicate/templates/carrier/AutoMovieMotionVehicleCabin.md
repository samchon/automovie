# src/templates/carrier/AutoMovieMotionVehicleCabin.ts#AutoMovieMotionVehicleCabin.operate

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionVehicleCabin.ts` places `Passage.course`, coordinate keys and `Reach.look` in one interruptible group. `beatOf` maps `begin` to the enclosing start, other strings to `goes` beats and explicit instant references through unchanged. Each key retains its coordinate, value and pace. A null aim endpoint keeps that aim open. `worked` aliases the course end and begins the returns. `returned` bounds `end` by their arrivals. The stated bearings continue outside the cut.

`AutoMovieMotionVehicleCabin.test.ts` plays beat moments, two driven joints, a control that passes from one end to the other while a second waits its turn, and a return, and checks that a watching body looks at the knob through its `aims`. `AutoMovieMotionVehicleCabin.manner.test.ts` varies two beats, the return and the travel of the control through `checkVaried` (both seeds, fresh replay, two table rows) and checks the grip and the return.

`AutoMovieMotionVehicleCabin.test.ts` checks both tips, both grips and the knob across `held`, `changed`, `turned`, `reached` and `worked`. The bar must ease to rest on both sides of each of its four keys, including the change of hand at 1.2 s. `assertRootBearing` checks the compiled bearing of the left post, its root link, the interval from the start through 1.4 s and the stationary root. A fixed post alone cannot prove that the bearing exists.

Earlier CI passed all 3 cases in the two cited Motions test files. Those results predate the current test changes.

With both 0.45 and 0.5 m arms a cut at 1 s releases the grip halfway along the 0.2 m slide. The tip still meets the grip on the incoming side. `assertMovingCut` checks the grip pose, rates against one-sided differences, event order and active relations. All five cases in the two files passed in the earlier run.

An aim can reach the knob at its last named beat. `Reach.look` now gives a finite goal a moment at coincidence while an open aim has no release. Motions needs the driven coordinates, grip transfer and gaze direction on both sides of that beat and the moving slide cut on this revision.

Compare the hand and lever in the control’s local axes before and after each handover. Use 0.5% of the original handle span for displacement and dimension error, and 0.5° for full orientation. For a gaze with no twist constraint use the sight line. Judge coordinate values, pace and release times by their own declarations.

- satisfied: false
