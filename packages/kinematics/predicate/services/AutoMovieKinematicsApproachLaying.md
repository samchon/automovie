# src/services/AutoMovieKinematicsApproachLaying.ts#AutoMovieKinematicsApproachLaying.lay

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The values and rates of the poses, the seconds, peaks and shares of the targets and the tolerance decide the curves. All come from the caller, which takes them from the declaration and from solved poses. The path runs through `src/internal/approach-laying`, `refuseWay`, `findPieces` and `localizeRoot`, the eased step of `AutoMovieKinematicsEasedStep` and the shared cubics and linear algebra of geometry. It knows bodies and coordinates by number, reads no rig, and takes each coordinate by itself.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Movements to several targets are added as Henis and Flash describe (NIPS 4, 1991, section 2.1, read). Their two movements became any number, and the sizes are solved by elimination so that every target is met. Three parts are derived here and have no published source: the second term that carries a rate which one step cannot give, the rest at a turning point while two movements overlap, and the addition that leads through a pose half way.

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
| 90, turn between two attitudes | the even turn is missed by at most 0.92 there | degree | every root |

The bisections end at their width. Where the least pivot is not reached the request is refused as `undecided`. The smaller of both tolerances is taken for a coordinate, because the request does not say whether it turns or slides.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig, so `AutoMovieKinematicsApproachLaying.test.ts` varies numbers. It lays 300 random chains of up to eight targets with speeds of either sign and expects each value and speed at its second and no jump of value, speed or acceleration at any knot. It lays 200 chains without speeds, with early and late peaks, and expects no turning point to be passed and no way back. It scales a way from 5 mm to 500 m, turns a place into other axes, compares a turning root with the even turn, takes over a running movement, and compares the rest behind a target with the way that follows from the speed. All 26 cases passed in a plain Node process on 2026-12-24. The suite itself runs in CI.

Refused as impossible are seconds that do not rise, a begin outside of its movement, a stop before another target, and two seconds for one half way. A speed of three times the mean one and more is refused by the stated bound. Four requests are possible and refused all the same: a root that turns by more than 90 degrees between two targets, a running curve with passes, one with several spans, and one in the frame of a holder. The repair is the addition for large turns and the cut of such curves at the begin. A root that is led past a target is not told in `beyond`, whose entries name a coordinate only.

- satisfied: false
