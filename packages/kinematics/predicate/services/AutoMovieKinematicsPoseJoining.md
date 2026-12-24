# src/services/AutoMovieKinematicsPoseJoining.ts#AutoMovieKinematicsPoseJoining.join

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The knots with their values and rates, the unknowns, the holders and the base decide the curves. The caller takes them from the solve and the staging. The path runs through `src/internal/pose-joining` and `refuseWay`, the sweep of the holder's tree and the shared cubics and quaternions of geometry. Bodies, links and coordinates are numbers. A finding quotes the id of a body and decides nothing by it.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Solves at single moments whose differences from the movement below are joined follow Lee and Shin (SIGGRAPH 1999, sections 3.1 and 4.2 to 4.5). Cubics with the slopes that satisfy the constraint follow `SmoothConstrainedInterpolator::Make` of Klampt at 371bb984, and the fading with rate 0 follows Kovar, Schreiner and Gleicher (SCA 2002, sections 4.2 to 4.5). All were read, and no code was taken. A cubic misses the true movement by at most the fourth power of the piece over 384, times the greatest fourth derivative.

There is no tuned number. A single pose gets a piece of 1 s, because a curve needs a length, and its value is the same at every second. Nothing is searched, so no limit ends the work.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsPoseJoining.test.ts` uses the rigs with four and with six legs and a ground without a joint. It expects random cubics in all coordinates to be met, alone and over a base, both rates at a knot to be kept, the least integral of the squared acceleration for a growing correction by its formula, an error of a turning root that falls with the fourth power, and one constant curve for a body that is held in a swinging link. These six cases passed in a plain Node process on 2026-12-24. Three older cases read the staging of an excavator, whose shared test rig is refused at its admission, so they have not passed yet.

The refusals are impossible requests: two poses at one second, two places at one second, a pose without rates or without the body, a correction in another frame than its base, and a correction of an attitude that has none below it. A root whose holder is not rigid in a link is refused too, and the reason names the world as the way out.

- satisfied: false
