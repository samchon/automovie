# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.carry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[carryBodyTies](../../src/internal/joint-keeping/carryBodyTies.ts) advances what the ties of a body remember to the given coordinate values. It passes the rig, the values and the allowance of each coordinate to `AutoMovieGeometryRigRoomOperations.carryTies`. Geometry owns the [law of the tie](../../../geometry/src/internal/rig-room/carryChangingTies.ts). The law reads the condition, the begin and the one way that a coupling declares. No branch names a motion, action, character or rig, and nothing is solved.

[firstTies](../../src/internal/staging-playing/firstTies.ts) asks for the state in the declared pose, [readBegunTies](../../src/internal/staging-playing/readBegunTies.ts) in the pose in which a body begins, and [passTies](../../src/internal/staging-playing/passTies.ts) at the end of a leg.

- `src/services/AutoMovieKinematicsTieCarrying.test.ts#carry, valuesAt, and missesOf track slack/ratchet ties, curves, and per-unit allowances across unrelated rigs and scales` carries a ratchet of a gearbox at 0.05 and 10 times its size through a passed tooth and back.
- `src/internal/staging-playing/nextTies.test.ts#it engages where its condition is met, and nothing is said of what is not finished` and `src/internal/staging-playing/nextTies.test.ts#the second hinge stands up to there and goes along from there on, from where it was` carry a conditional tie between two hinges.

These cases were read. They have no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A rig without couplings returns at once. Neither its values nor its allowances are read. The case above counts zero reads of the values there and checks the five states of the ratchet beside it.
- Direct calculation: reviewed and applied. The next state follows from the state before and the values. Nothing is searched.
- Solving: reviewed and not applicable. The values are given.
- Decomposition: reviewed and applied. Each body carries its own ties, and each tie reads its own coordinates.
- Bounds: reviewed and applied. [missesOf](../../src/internal/finding-placing/missesOf.ts) gives the allowance of each coordinate in its own unit. A tooth counts as reached within `1e-9` of a pitch.
- Simplification: reviewed and applied. A caller that needs the allowances itself passes them, as `readBegunTies` does.
- Approximation: reviewed and not applicable. No curve is fitted. The operation is right as long as nothing engages, lets go or turns back between two calls. [nextTies](../../src/internal/staging-playing/nextTies.ts) keeps this for the callers. It cuts a leg at the next such second, which `AutoMovieGeometryRigRoomOperations.nextTieChange` finds. Geometry owns the resolution of that search, which passes over a change that is undone within one picture.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The answer is a function of the arguments, and the operation keeps nothing. So an edit that is undone gives the first states again, and a fresh compilation gives the same ones. `passTies` hands the states of one leg to the next. Where a change at that second has already set them, it takes these and carries nothing.

The ties are carried while a staging is compiled. The written motion holds the resulting curves, and playback does not come here. There is no global cache.

- satisfied: true

# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.missesOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[missesOf](../../src/internal/finding-placing/missesOf.ts) lists by how much each coordinate of a rig may miss a bound. [coordinateAllowance](../../src/internal/least-work/coordinateAllowance.ts) gives a joint angle the lesser of the tolerated angle and one milliradian. Any other coordinate has the [tolerance](../../src/internal/least-work/coordinateTolerance.ts) by which two of its values are one. The rig states the unit, and the staging or the channel states the tolerance. No branch names a motion, action, character or rig, and nothing is solved.

`readBegunTies`, `nextTies` and `carry` use the same list. The case `carry, valuesAt, and missesOf track slack/ratchet ties, curves, and per-unit allowances across unrelated rigs and scales` in `src/services/AutoMovieKinematicsTieCarrying.test.ts` checks the slide of a gearbox at two sizes against the tolerated distance. For the two hinges it only checks a positive number. It has no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. One allowance is written for each coordinate and none for a rig without coordinates. `carry` does not ask for them on a rig without couplings.
- Direct calculation: reviewed and applied. Each allowance follows from the rig and the tolerance.
- Solving: reviewed and not applicable. Nothing is unknown.
- Decomposition: reviewed and applied. Each coordinate is read by itself.
- Bounds: reviewed and not applicable. The operation neither searches nor stops early. It supplies the bounds that others use.
- Simplification: reviewed and applied. One array of the final length is filled in a plain loop.
- Approximation: reviewed and not applicable. The allowance is a stated limit and estimates nothing. No case compares the allowance of a hinge with its expected number.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A caller with several reads of one rig keeps the array, as [readBegunTies](../../src/internal/staging-playing/readBegunTies.ts) does between carrying the ties and comparing them. The operation keeps nothing, and there is no global cache. The answer hangs on the rig and the tolerance alone. The public case doubles the tolerated distance, restores it and compares the restored list with the first one.

The list serves compilation. Playback does not ask for it.

- satisfied: true

# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.valuesAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[coordinatesAt](../../src/internal/joint-keeping/coordinatesAt.ts) gives every coordinate of a body at one second and side of a staged motion. A coordinate without a curve keeps its still value. Geometry reads the curve through `AutoMovieGeometryCubicPieceOperations.readStagedCurve`. The body, its rig and the motion come from the caller. No branch names one of them, and nothing is solved.

The case `carry, valuesAt, and missesOf track slack/ratchet ties, curves, and per-unit allowances across unrelated rigs and scales` in `src/services/AutoMovieKinematicsTieCarrying.test.ts` reads both sides of a cut and still values beside a moving one. `src/internal/staging-playing/nextTies.test.ts` reads two coupled hinges of a played staging. Neither has a run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Only a coordinate that has a curve is read. The case counts zero reads of a curve that no coordinate uses. The value of 10 at the middle second shows that the used one is read.
- Direct calculation: reviewed and applied. Each value is a cubic at one second.
- Solving: reviewed and not applicable. The motion is given.
- Decomposition: reviewed and applied. Each coordinate is read by itself.
- Bounds: reviewed and not applicable. The operation reads one second and has no search to stop.
- Simplification: reviewed and applied. The curve reader writes into the copied still values, so no further buffer is needed. Curves that share their times are located separately. `readBegunTies` asks once for each body that begins, where an index for them would cost more than it saves.
- Approximation: reviewed and not applicable. The stored cubic itself is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reads the written motion, copies the still values and keeps nothing. So the same motion always gives the same values, also after an edit that is undone. `readBegunTies` is its caller in production and asks once for each body that begins in a leg. It asks for the written motion only when such a body has ties.

Playback uses its own [prepared reader](../../src/internal/staged-motion/prepareMotionReader.ts) and does not come here. There is no global cache.

- satisfied: true
