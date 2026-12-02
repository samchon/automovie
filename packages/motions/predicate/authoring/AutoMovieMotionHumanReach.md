# src/authoring/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.strike

## @evidence contracts/development/common.md#meaningful-documentation

The declaration states the drive's units and direction, event timing, wind-up and follow-through, skill gains and the prepare-time refusal axes.

## @evidence contracts/development/implementation.md#principled-implementation

The peaked profile integrates the quintic minimum-jerk speed rise and fall, each covering half the contact speed times its duration. The past-peak profile uses a minimum-jerk position. Its speed relative to its peak is `16 u²(1 − u)²`, giving the contact fraction on its descending side. The two pieces of the position retain this profile through the contact key. A rest-to-rest correction places the wrist at shifted position keys while preserving the drive's velocities there. [Flash and Hogan, Eq. 4](https://doi.org/10.1523/JNEUROSCI.05-07-01688.1985) · [Henis and Flash, movement superposition](https://proceedings.neurips.cc/paper_files/paper/1991/hash/7d04bbbe5494ae9d2f5a76aa1c00fa2f-Abstract.html)

## @evidence contracts/development/implementation.md#efficient-algorithms

The command resolves phases, target frames and skill gains at preparation. It fits at most five limb keys, then prepares up to four position segments. Each segment stores one polynomial per axis, with at most seven coefficients. The evaluator reads the segment by time and evaluates its coefficients without preparing the trajectory again.
