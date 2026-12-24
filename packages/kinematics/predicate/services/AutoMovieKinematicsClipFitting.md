# src/services/AutoMovieKinematicsClipFitting.ts#AutoMovieKinematicsClipFitting.fit

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The recording gives the tracks, `links` the tree that they move, the rig its links, axes, ranges, ends and sites, and the map what stands for what. The thresholds of a found touch, the scale, the pace and the tolerances are inputs without a default. `fitClip` and its helpers in `clip-fitting` read links, coordinates and touches by number. A name is read only to find what the map names and to write statements and findings. No name is searched for a meaning, and a chain has any number of links on either side.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

No code of these sources is taken, and each was read at its revision, unless it says otherwise.

| Step | Source |
| --- | --- |
| Turn of a recorded link over its compared pose, laid on that of the rig, and the place of the root | Godot 6b1d9928daae (MIT), `retarget_modifier_3d.cpp` |
| One factor on the way of the root | UniVRM 0c9d3359e661 (MIT), `Vrm10Retarget.cs` |
| Angles of up to three axes | own closed form: the dot product of two attitudes as a form of two rows and columns, whose greatest value is a singular value |
| Swing and twist of a ball | the definition of the ball in the rig's contract, by the split that geometry has |
| Choice among the solutions | one pass forward over all seconds that keeps the best way to each solution |
| Touches that are found | Motion-Matching 57b7250e0d34 (MIT), `generate_database.py`, for the speed, and Momentum fbe46119a015 (MIT), `support_contacts.cpp`, for the distance |
| Touches as conditions above the carried pose | holosoma e71feb771f4c (Apache-2.0), `interaction_mesh_retargeter.py` |
| One place for a touch | least squares over its whole span, with the distances of sites on one link kept |
| Fewest keys | Ramer, Douglas and Peucker as in ozz-animation 744eb9d99f60 (MIT), `decimate.h`, with cubics between the keys |
| Time for another size | the seconds times the root of the scale leave the acceleration of a fall as it is. Alexander and Jayes, Journal of Zoology 201 (1983), are known from the abstract alone |

| Constant | Value | Origin and range |
| --- | --- | --- |
| `UNIT_TOLERANCE` | 1e-4, no unit | the error of a quaternion's length with which external motion is admitted |
| `CLIP_DEGENERATE` | 2.1e-8, no unit, and in degrees for an excess | the root of the rounding of a sum of four products of numbers up to 1. It holds for every size |
| 90 degrees for a jump | degrees | with outer axes square to the middle one, both solutions differ by 180 degrees there, so of staying and changing over one steps by less |
| 64 sweeps and 256 roundings of the singular values | no unit | those with which geometry fits the normal of a surface. The matrices have three rows or columns and no size in them |

An interval of the recording is halved until the cubics follow it within half of a tolerance or its half is shorter than the tolerance of time. What such a short interval still hides is not told apart. The search for keys ends because each step makes one sample a key. Singular values that do not settle in their sweeps are an error of the call and no answer.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsClipFitting.test.ts` fits recordings that are made by formulas, so the place of every joint and foot is known. It walks bodies with two, four and six legs, of 0.01 to 100 times the size, with joint axes turned at random and with legs of unequal length. It walks a two-legged body of balls and hinges with level feet, and a four-legged one with two carriers. An arm moves the boom and stick of a digging machine, and chains of one to four links move chains of other numbers. It varies a range that is too small, a deck that moves and turns, stated and found touches, two sites on one link, a throw at another size, a recording that repeats, all names, and the number and kind of the keys. A slide with a range, a channel, an end that keeps its place, a direction from another compared posture and a recording that jumps have a test each. `solveAxisAngles.test.ts` compares the angles of one to three axes with the sides of a triangle on a sphere, and `chooseAngleBranches.test.ts` the choice with all 4,096 sequences. `clampJointAngles.test.ts` compares joints of one to three axes that their ranges cut with every fifth degree of each axis that is still free.

The refusals are a name that does not exist and a scale that no touch tells. Nothing could stand in for either.

Missing: a run of these tests as they stand. Only an earlier form of the walks was run, by itself in plain Node: with two, four and six legs, of four sizes and with unequal legs. It agreed with the formulas within the tolerance and what 60 straight pieces in a second leave out. One test waits for the pose solve: a base corrected to a target between three recorded heights. `AutoMovieCompilerStagingClip.test.ts` in the compiler takes walks on legs of unequal length through the whole compilation, and has not run either. Where several ranges cut one joint, each axis is set to its bound in turn, and whether another set of bounds comes nearer is not compared. No recording of a real animal or machine was fitted. Repair: run the tests when the services behind them have their bodies, compare all sets of bounds, and fit one such recording.

- satisfied: false
