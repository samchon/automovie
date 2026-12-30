# src/templates/interaction/handling/AutoMovieMotionToolUse.ts#AutoMovieMotionToolUse.useTool

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionToolUse.ts` uses `brought` to declare the ready placement through `Reach.bring`. `ready` aliases `comes/arrival`, where `Reach.repeat` starts with the supplied stroke places, touches, period and count. `done` aliases `works/end`. It either ends the act or starts a return whose arrival supplies `end`. `borne` retains the stance outside the cut. The repeat receives each place’s `sets` unchanged, leaving the compiler to preserve an implicit approach when the later arrival is cancelled.

`AutoMovieMotionToolUse.test.ts` plays `returns` set and null, empty and non-empty `touches`, compiled `bearings` and `balanced` with every balance row met. `AutoMovieMotionToolUse.manner.test.ts` checks stroke places and return through `checkVaried` (both seeds, fresh replay, two table rows).

`AutoMovieMotionToolUse.test.ts` checks the arm and tip at `ready`, `done`, `end` and each `touchSets0` pass boundary. The two passes must emit instant events in order at 1.2 and 1.8 s. Both sides of each border must agree in pose, link velocity and coordinate rate. Active contacts follow the declared intervals.

Earlier CI passed all 6 cases in the two cited Motions test files. Those results predate the current test changes.

All six earlier cases passed. In an earlier run, both new implicit departures lost all incoming speed at a cut at 0.9 s. The earlier comparison with an uninterrupted stroke measured a tip error of 126.510 mm with 0.45 m bars and 126.608 mm with 0.5 m bars. With `sets: 1` both controls previously passed. The `sets: null` approach from the ready place at 0.8 s to the downstroke at 1 s disappears when its arrival is cancelled. Owner: Kinematics scheduling. Repair: retain the incoming implicit approach and pass the four cut comparisons and both files.

In an earlier run, the two files passed 8 of 10 cases. The implicit departures still missed by 126.510 and 126.608 mm. Both explicit departures passed. A later selection reproduced the same two implicit misses while the explicit controls and all four parcel reuse checks passed. Kinematics corrected `schedule-setting/openMoments.ts` to retain an approaching goal without an explicit start when its arrival is cancelled. The Kinematics owner verified the four original cuts. After the correction, all six remaining ToolUse cases passed in a 10/10 selection. Together the two runs cover the nine stroke cases and the separate manner case after the scheduling correction.

The cut results and the other results come from different working revisions. Motions and Kinematics still need one revision covering the explicit and implicit stroke approaches, continued bearings and varied return together.

The two recorded bar lengths give independent 0.5% position and size limits of 2.25 mm and 2.5 mm. Compare the tip in the work surface’s axes at the same moment in the reference stroke and the interrupted stroke. A full tool rotation error above 0.5° also fails. The old 126.510 and 126.608 mm discrepancies exceed both positional limits. No same-revision measurement here establishes the repaired result.

- satisfied: false
