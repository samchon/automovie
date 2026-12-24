# src/services/AutoMovieKinematicsPathTiming.ts#AutoMovieKinematicsPathTiming.time

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The curves with their limits, the pace, the speeds at both ends and the rests decide the result. The path runs through `timePath` and the files beside it in `src/internal/path-timing`, `timesFinding`, `easedStep` and the cubic pieces and searches of `@automovie/geometry`. Curves are told apart by how a limit is measured on them: along the values, along a length or along an angle. The labels of limits are read for the text of a refusal alone.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

| Part | Method and source |
| --- | --- |
| Fastest over curved values | controllable ranges backward and greatest steps forward over the squared rate, TOPP-RA `8a2a9252` and Pham and Pham, IEEE Transactions on Robotics 34(3), 2018 |
| Limits between the samples | rows at the Bernstein coefficients of each cell. A polynomial stays within the range of its coefficients |
| Fastest over straight ways and over the length of a place or an attitude | the profile with and without a stretch at full speed, Ruckig `14c9814f`, `position_second_step1.cpp` |
| Longer than the least | mixing of the fast and the slow profile, TOPP-RA `desired_duration_algorithm.py` |
| Eased | three pieces of constant change of acceleration, as in `AutoMovieKinematicsEasedStep` |
| Even | one speed between two ramps of two such pieces each |
| Least duration of the two last | the greatest share of a limit by dividing ranges until upper and lower bound meet |

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 100 cells | the least number of TOPP-RA | 1 | curved values. The duration lies up to 3 % above the least one in the tests |
| 5e-5 | what a piece over a length may miss, taken off the limits before | share of a limit | a place or an attitude alone |
| 3e-5 and 1e-4 | closeness of the greatest share and of the least duration of a law | share | eased and even. The duration is never below the least one by more than rounding |
| 0.999 | from this share on a limit is listed as reached | share | the list for the author, and no limit |

The kinds of pace `damped` and `keyed`, marks, repeats, a limit of jerk with the fastest pace or along a length, and a place that bends together with other limited curves are refused as `unsupported`. The signature names these forms, so the method is not complete for it. The repair is their part of `timeStretch`.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig. `AutoMovieKinematicsPathTiming.test.ts` times a hinge of 90 degrees, an arm that sets a thing down and a carriage on a rail of 400 m by the same law, with seconds worked out by hand. It reads speed and acceleration of random joints and of ways in space by the chain rule at many seconds in each piece, and none exceeds its limit. Seven committed cases and twenty added ones passed in a plain Node process on 2026-12-24. So did 120 further random ways with one to four curves and 45 ways in space, for the three kinds of pace. The suite itself runs in CI. A way that almost stops to follow its parameter is refused as `undecided`: 8 of 45 random ways with even parameters, and none of 45 with parameters along their length. The promises of the forms that are refused have no test yet.

- satisfied: false
