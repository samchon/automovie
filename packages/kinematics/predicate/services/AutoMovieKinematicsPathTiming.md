# src/services/AutoMovieKinematicsPathTiming.ts#AutoMovieKinematicsPathTiming.time

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The curves with their limits, the pace, the speeds at both ends, the marks and the rests decide the result. The path runs through `timePath` and the files beside it in `src/internal/path-timing`, `timesFinding`, `easedStep`, `unrollPieces` and the cubic pieces and searches of `@automovie/geometry`. Curves are told apart by how a limit is measured on them: along the values, along a length or along an angle. The labels of limits are read for the text of an error alone.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

| Part | Method and source |
| --- | --- |
| Fastest over curves that bend | controllable ranges backward and greatest steps forward over the squared rate, TOPP-RA `8a2a9252` and Pham and Pham, IEEE Transactions on Robotics 34(3), 2018 |
| Limits between the samples | rows at the Bernstein coefficients of each cell. A polynomial stays within the range of its coefficients. Along a length the slope is bounded from below by its chord and its greatest second derivative |
| Fastest over straight ways and over the length of a place, an attitude or a number that never turns back | the profile with and without a stretch at full speed, Ruckig `14c9814f`, `position_second_step1.cpp` |
| The same with a limit of jerk | gain to one speed, that speed and loss of it, Ruckig `14c9814f`, `position_third_step1.cpp`. The speed between follows from the way by bisection, and the durations without a course from the way of a fall to a lower speed and back |
| Fastest with a limit of jerk over curves that bend | the mean of the fastest course without it over a window. It keeps every limit and is not proven to be the least |
| Longer than the least | from rest to rest the fastest course at a slower pace. With a speed at an end, mixing of the fast and the slow profile, TOPP-RA `desired_duration_algorithm.py`. With a limit of jerk, lower limits, a change of speed at another second, or a fall between the ends |
| Eased | three pieces of constant change of acceleration, as in `AutoMovieKinematicsEasedStep` |
| Even | one speed between two ramps of two such pieces each |
| Damped | the closed solution of the critically damped spring |
| Any time between any two speeds, where no course keeps the limits and the pace | the even pace whose ramps leave at least half of the way to the speed between them |
| Keyed | least squared acceleration through the marks, as in a cubic spline, with each rate held where no piece runs back |
| Least duration of the last four | the greatest share of a limit by dividing ranges until upper and lower bound meet |
| Stretches in which a limit is reached | the same bounds from both sides, divided until a part is reached everywhere or nowhere |

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 100 cells | the least number of TOPP-RA | 1 | curves that bend. The duration lies up to 3 % above the least one in the tests |
| 0.03 | the slope along a length differs by at most this share in one cell | share | a place or an attitude beside other limited curves. The duration lies 0.5 % above the least one in the median and 31 % at worst of 37 random ways |
| 5e-5 | what a piece over a length may miss, taken off the limits before | share of a limit | a place or an attitude alone |
| 0.01 | the room of such a piece below the limit of jerk, and the greatest jump of a bend that counts as an error of a fit | share | limits of jerk. The duration grows by at most 0.7 % |
| 1/10 | least slope of a number that is timed over its length, over its greatest one | 1 | limits of jerk. Below it the mean over a window takes over |
| 1e-4 | longest piece over a length that is written from its begin | share of the time | rounding of places |
| 3e-5 and 1e-4 | closeness of the greatest share and of the least duration of a law | share | all paces but the fastest. The duration is never below the least one by more than rounding |
| 2e-4 | taken off the limits before a course is averaged, above the closeness of the test | share of a limit | jerk over curves that bend |
| 1/200 to 2, and 8 shares with 6 windows | the windows that are tried, over the time without the limit, and with speeds at the ends | 1 | jerk over curves that bend. The loss is stated below |
| 1/4 and 384 | longest piece of the damped law, and the error of a cubic through places and speeds | radian, 1 | damped |
| 0.999 | from this share on a limit is listed as reached | share | the list for the author, and no limit |
| 1e-4 | the bounds of a part lie so near that its ends decide | share of a limit | the same list. A touch of a limit that is missed lies below 0.9991 of it |

The mean over a window has no bound of what it loses against the least duration. On 80 numbers with an uneven parameter, whose least duration follows from their length, it lost 1.3 to 1.9 % in the median and 41 % at worst, and for one no course was found. So a stated time below such a least duration is told as `undecided`. Such a number is timed over its length instead, which lost 0.7 % at worst. For several curves that bend no least duration is known to compare with.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig. `AutoMovieKinematicsPathTiming.test.ts` times a hinge of 90 degrees, an arm that sets a thing down, a carriage that waits on a rail and a train that is held by two marks by the same law, with seconds worked out by hand. It reads speed, acceleration and the change of it of random joints and of ways in space by the chain rule at many seconds in each piece. 210 random ways between random speeds are given a random time under every pace, and each has a course that goes only forward, in that time and with these speeds. The tests passed in a run of this file alone. In a plain Node process, with an earlier form, 18,000 durations of 1,500 random straight ways between two speeds were asked for: 13,205 kept every limit and met both ends, 1,723 were told to lie in the one gap, and 256 ways were too short for their speeds. A way that almost stops to follow its parameter is told as `undecided`: 8 of 45 random ways with even parameters, and none of 45 with parameters along their length.

- satisfied: true
