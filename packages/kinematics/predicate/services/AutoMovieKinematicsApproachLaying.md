# src/services/AutoMovieKinematicsApproachLaying.ts#AutoMovieKinematicsApproachLaying.lay

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The values and rates of the poses, the seconds, peaks and shares of the targets and the tolerance decide the curves. All come from the caller, which takes them from the declaration and from solved poses. The path runs through `src/internal/approach-laying`, `staged-answers`, `refuseWay`, `turnBetween`, `findPieces` and `localizeRoot`, the eased step of `AutoMovieKinematicsEasedStep` and the shared cubics and linear algebra of geometry. It knows bodies and coordinates by number, reads no rig, and takes each coordinate by itself.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Movements to several targets are added as Henis and Flash describe (NIPS 4, 1991, section 2.1, read). Their two movements became any number, and the sizes are solved by elimination so that every target is met. Four parts are derived here and have no published source: the second term that carries a rate which one step cannot give, the rest at a turning point while two movements overlap, the addition that leads through a pose half way, and the one that makes a turn above 90 degrees even.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 0.32, least part of the step that is done at a target with speed | choice between running on far behind the target and going back before it | share of the step | every size |
| 1/2 and 1, shares of the second term | choice, the pair with a small way back of six that were tried | share of the time | every size |
| 0.85, share for a rate against the way | choice, the least way beyond the target of four that were tried | share of the time | every size |
| 1/2, most that an early movement has done of the way before it | choice, at 1 the movement before it vanishes | share of the way | every size |
| 3, bound of the speed over the mean one | choice, from there the coordinate goes far back | 1 | every size |
| 2, rounds of shares and sizes | the sum is exact after each, more only move speed between two terms | 1 | every chain |
| 1e-6, least pivot | a rounding of 1e-16 comes out as 1e-10 of the way | 1, all entries are shares | every size |
| 2^-40, second term that counts as none | rounding of the system | share of the size | every size |
| 90, turn between two attitudes above which the even turn is added | the even turn is missed by at most 0.92 there | degree | every root |
| 12, pieces of that addition | choice, its error falls with their fourth power | 1 | every root |
| 2^-20, what a speed that is too great stays below the bound | the bound itself is not admitted | share of the bound | every size |
| 1e-6, what an angle may lack to half a turn | rounding of the four numbers | degree | every root |
| 1e-9, component of an axis that counts as none | rounding of the four numbers | 1 | every root |

The bisections end at their width. Where the least pivot is not reached the movements follow one another, and the answer says so as `undecided`. Each coordinate comes with the tolerance of its own unit.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig, so `AutoMovieKinematicsApproachLaying.test.ts` varies numbers. It lays 300 random chains of up to eight targets with speeds of either sign and expects each value and speed at its second and no jump of value, speed or acceleration at any knot. It lays 200 chains without speeds, with early and late peaks, and expects no turning point to be passed and no way back. It scales a way from 5 mm to 500 m, turns a place into other axes, compares roots that turn by 90 to 180 degrees with the even turn, takes over a running movement, and compares the rest behind a target with the way that follows from the speed. The suite in its present form has not run.

Nothing is refused. Seconds that do not rise, a begin outside of its movement, a stop before another target, two seconds for one half way and a speed of three times the mean one and more are laid as near as they can be, and each is told. A running curve with passes, with several spans or in the frame of a holder is possible and not calculated: the movement sets off from the state with its speed, its acceleration jumps, and an `uncalculated` says so. The repair is the cut of such curves at the begin.

- satisfied: false
