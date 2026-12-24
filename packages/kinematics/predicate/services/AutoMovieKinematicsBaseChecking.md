# src/services/AutoMovieKinematicsBaseChecking.ts#AutoMovieKinematicsBaseChecking.check

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The curves, the statements with their seconds, the unknowns that each statement reads and may move, the masses, and the ranges, limits and couplings of the rigs decide the result. Given distances and pushes come with the request. The path begins in `checkMovement` in `src/internal/least-work`.

- `findRequirements` lists what is asked, through `limitRequirements`, `ballRequirements`, `couplingRequirements` and `statementRequirements`. `readClearances` and `readSupports` add the distances and the balance. `keepAnswers` gives the answers of the last look to all that reads nothing that moved since then, by `findChanges`, `curveChanges` and `readsChange`.
- `cubicFaults`, `tableFaults`, `latchFaults`, `keyFaults`, `valueFaults`, `coordinateFaults`, `lockFaults`, `swingFaults` and `twistFaults` test numbers of coordinates.
- `statementFaults` tests what frames are asked, and with it `ringFaults`, `velocityFaults`, `rateFaults`, `touchFaults`, `turnCountFaults`, `wantedPlace` and `freeSince`. They read a frame through `seeFrame`, `sampleStatement`, `poseStatement`, `poseBody` and `wayCurves`, bound it through `statementBounds`, `rowBounds`, `turnVectorRate`, `surfaceReach` and `encloseRows`, and search with `searchFaults`.
- `readSupports` groups the bodies through `bearingGroups`, `movingBodies`, `pushedBodies`, `pushedIntervals` and `wholeBody`.
- `chooseSpans` names the solves, through `placedUnknowns`, `growOpenSet`, `correctionTime`, `crossingSeconds`, `targetSeconds` and `priceSpan`.

Beside the small helpers of that folder it calls `AutoMovieKinematicsFrameVariation.bound`, `AutoMovieKinematicsStatementMeasuring.measure`, `AutoMovieKinematicsTreeSweep.sweep`, `AutoMovieKinematicsHolderReading.read`, `AutoMovieKinematicsContactReading.read`, `AutoMovieKinematicsMassProof.prove` and `AutoMovieKinematicsPosePrice.price`. It uses the shared `walkBounds` and `StatementWalk` of `src/internal/motion-measuring`. Names are only compared with each other and written into the answer.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A number of a coordinate is one cubic in each piece. It is cut where it passes its bound, so the seconds outside are exact but for rounding. A table is linear between its rows, so its difference is a cubic there too, and so is a twist less one plane of its bound. The two swings of a ball are compared by the sum of the squares of their shares. That is one polynomial of degree 6 and lies between its control values, which is the convex hull property of the form of Bernstein.

A number between two frames is read at both ends of a part. Its rates are bounded by `AutoMovieKinematicsFrameVariation`. It lies within half of its two values and the way that its first rate allows, and within the control values of the cubic through both values and rates, wider by the error of cubic Hermite interpolation, `h^4 M / 384`. That constant is known from lecture notes seen in a search summary only, and the source was not opened. A part that neither bound decides is halved. The search ends when both ends and the middle are at fault, when none is and the bound reaches beyond them by less than a tenth of the tolerance, or when the part is no longer than the tolerance of time. What is not shown to hold then counts as violated.

The bound of a rotation vector was derived by hand. Its first rate is at most the turning speed times `(t / 2) / sin(t / 2)` for the turn `t`. Its fourth rate follows by the chain rule from the four numbers of the turn and the derivatives of `a / sin a`.

A wanted velocity is compared by the length of the difference. Between two seconds a velocity leaves the straight line by at most the square of the length times the bound of its second rate over 8. Whole turns are the integral of the turning speed since nothing held the body, summed by trapezoids whose error is at most `h² / 12` for each second and each unit of the second rate. Both errors are those of linear interpolation and of the trapezoidal rule.

A balance holds where `AutoMovieKinematicsMassProof` shows forces within the friction of the contacts that carry the common mass on its way. A phase without a contact asks nothing.

What is solved is the closure of what the violated statements may move over the statements and couplings that share it, without what something else places. A correction grows and fades over the seconds that the author states, else over the time in which the slowest open coordinate could cross its range by a cubic from rest to rest.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 1/384, 1/8 and 1/12, errors of the cubic, of the line and of the trapezoids | cubic and linear interpolation, trapezoidal rule | share of a rate times a power of the time | every size, because they are shares |
| 0.1, reach of a bound beyond what was read that ends the search | chosen: an error may cost a solve and never hides a miss | share of the tolerance of the statement | the same |
| 0.1, step to which a missing balance and a sum of turns are known | chosen | share of the tolerance | the same |
| `2^-44`, rounding of a cubic | above the few products and sums that give a value, each `2^-53` of its result | share of the greatest sum of sizes in the piece | the same |
| `2^-40`, rounding of a square of a cubic | the same with the products of the square and its halvings | share of 1, the border | every pair of ranges |
| 1.5 and 6, greatest rate and acceleration of the crossing | derivatives of `3s² - 2s³` | share of way over time, and over its square | exact |
| 3 and 8, rounds of a solve near a base and without one | trial outside the repository on one made-up person: 95 of 100 solves up to 5 cm from the base. The 8 is chosen | rounds | the price in the report alone. It decides nothing |

A correction whose open coordinates have no range or no limit takes all the time up to the next target that is met, or to the end of the staging. The answer has no field that says so.

Everything that cannot be tested is named in `untested` with its reason: a frame at a nearest point on a surface or on a loose part between two seconds, a balance with an unknown mass, friction or push, a clearance whose distances were not given, a way whose wanted place nobody gives, and turns whose free flight is not known. An empty list of violations beside a list of these is no proof.

Missing: a balance while a force from outside acts, a coordinate at a stated rate under a pace that is not even, and a lock with a condition. Nobody gives that force, that pace or the times of that condition as curves, so all three stay untested.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsBaseChecking.test.ts` runs a driven hinge of a machine, a hinge in the back of a body on four legs and one direction of a ball on a body with two legs through the same cases. They have a limit of speed and acceleration, one of speed alone, and none.

- A range is left between the two seconds at which the curve passes it, and is proven before and behind them.
- A wish opens the same coordinates over the same seconds in 30 steps of its target.
- A miss at the end of a minute of rest starts no correction before the slowest joint needs it. A target that is met cuts that time. The author's own growth comes first.
- The author's list of coordinates and the root are kept, and with nothing to move there is a violation and no solve.
- Two wishes are one solve only when they share a coordinate at one time.
- A sum, a table and a latch are found violated at the second and by the amount known by hand, and open both of their coordinates.

Six cases raise the first hinge of the machine along a parabola with roots known by hand. They check a miss of 0.00001 degrees and that a look behind another one answers as a first one does. Two cases compare curves piece by piece.

Seven cases let bodies stand on what bears them. A mass over the foot is proven, one beyond the edge is found from the second at which it passes it and by its amount, and a load that is carried counts. A flight asks nothing. An unknown mass and an unknown push leave the balance untested.

Twelve cases ask something between two frames whose movement is known by hand: a distance, a place, a foot that lifts off, speeds along a line and about an axis, the change of a distance and of a coordinate, a lock, a way, the speeds of a touch, whole turns, and a ring that opens. Three cases bound the swings and the twist of a ball. One lays a board of five heights under one foot of a body whose base knows only the flat ground. It has to open that leg alone, over the same time for every height.

Five cases passed in a plain Node process on 2026-12-24. One failed on a wrong range in the test, which was corrected and not run again. All others have never run, and neither have the balance, the ball and everything that is asked between two frames. The bounds of a rotation vector and the search over a part were checked by hand only. The suite itself has not run.

- satisfied: false
