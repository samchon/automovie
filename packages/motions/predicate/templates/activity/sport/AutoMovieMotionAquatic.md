# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.treadWater

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The base and the limb additions previously accepted only a fixed ramp. The staging declarations also accept variable ramps and limb phases. One ramp must apply to the whole swimmer and one phase to every wave on the same limb. Compare the limb extrema and the approach to the base on both sides of the ramp.

`sharedNumber` names one `@Aquatic/period` for the sum in the base duration and for each `Posture.layOver` wave. Previously an unkeyed occurrence could end the base partway through a limb cycle. `AutoMovieMotionAquatic.manner.test.ts` still needs the unkeyed case, with the surface-relative position within 0.5% of swimmer length, joint angles within 0.5° and the exact stop event.

`edge` anchors `holds/end` to the base named `means`. A negative joint sign becomes a sum factor on the mean and a coordinate factor on its wave. A constant curve still contributes a base key and adds no wave. Motions needs to compare the moving surface and each signed joint through the ramp and final cycle, including the no-sine branch and a cut during a wave.

Composes a `base` of means owning the clock, `Posture.layOver` limb waves of the authored sines and phases, and a settled `stays` frame. The base runs from `begin` to `begin` plus `period` times `cycles` (a declared `sum`), the `holds` group names the pass edges `begin` and `end`, and each wave and `stays` last to `holds/end`. `body`, `period`, `limbs`, `cycles`, `ramp` and `stays` are all required, and the builder evaluates no wave. The exported `KICK`, `SCULL` and `CYCLE` are measured data that an author passes in; they are never used as defaults.

`AutoMovieMotionAquatic.test.ts` reads the clock of 8 and 16 cycles and a drawn period, plays `CYCLE` at three statures, and reads knee and elbow values, a mirrored rig, the staying frame and `ramp` growth. `AutoMovieMotionAquatic.manner.test.ts` varies `period` through `checkVaried` (both seeds, fresh replay, two table rows) and reads the joint at the turns of each cycle and the staying frame.

Earlier CI passed all 11 cases in the two cited Motions test files. Those results predate the current test changes.

In an earlier run, `AutoMovieMotionAquatic.manner.test.ts` passed both seeds, their fresh replays and the two rows. It checks the treading arm's pose and joint rates on both sides of the event where the waves stop. `cycles` is a whole count. The drawn quantity is the period. The ramp check passed. Motions still needs the complete suite.

`transitionActs.ts` puts two 0.75 s cycles with a 0.375 s ramp before the next act. The handover from `afloat` to `tip` at `tread/end` needs checking alongside the opposite knee phases in `swimCases.ts`.

In `AutoMovieMotionAquatic.manner.test.ts`, at 1¼ of the four periods the arm is between its 30° and 10° turns. `checkVaried` interrupts that stroke and requires the other swimmer to finish all four periods.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.swim

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The path belongs to the cuttable `way` alongside the repeated limbs. The period, phases and overlaps remain on their respective parts. `AutoMovieMotionAquatic.manner.test.ts` must compare the carrier’s final local position within 0.5% of the reference stroke travel and its constrained attitude within 0.5°. A zero travel uses the swimmer’s body length. Neither the interrupted nor the complete run has a current verdict.

`way/strokes/end` comes from the pass edge in `Passage.repeat`. The `carries` path names that same end inside `way`, so changing the stroke count must change the travel interval without altering the carrier’s points or the part phases. The outstanding comparison includes the body’s local position and attitude on the carrier, limb rates through the pass boundary and a cut before the last stroke.

Composes `Passage.repeat` of the authored strokes and one path statement along the carrier's way, both from `begin`; `end` follows the last pass and the path ends there. Each stroke part supplies its own `overlap` to `Passage.repeat`.

`AutoMovieMotionAquatic.test.ts` plays parts with joints, positions and contacts and reads their moments along the way. `AutoMovieMotionAquatic.manner.test.ts` varies `period` and one bend value through `checkVaried` and reads the bend and the carried trunk.

Earlier CI passed all 11 cases in the two cited Motions test files. Those results predate the current test changes.

In an earlier run, the varied stroke passed. `AutoMovieMotionAquatic.manner.test.ts` locates the first stroke border at half the action duration. It compares both sides of this event and the end of the carrier path for the arm and moving trunk. Motions still needs a passing full suite.

`transitionActs.ts` starts the swim at `tip/end`. In `swimCases.ts` the crawl and faltering stroke now state the right palm’s own keys in order. `swimWay.ts` no longer shifts and sorts them or expands the kicks. The carrier keys reference shares between `swims/begin` and `swims/end`, while the waterline checks still sample independent seconds. The transition and the new carrier timing need playback alongside the varied stroke.

In `AutoMovieMotionAquatic.manner.test.ts`, the arm interrupted halfway to `way/strokes/way/reach0` must carry its rate through the cut. Both passes and the other swimmer’s reach remain on their original clocks.

- satisfied: false
