# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.count

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[countTouches](../../src/internal/contact-resting/countTouches.ts) counts the rounds that each touch had, or gives one back. [touchKey](../../src/internal/contact-resting/touchKey.ts) names a touch by its two links in either order and the statement of their meeting. [findTouches](../../src/internal/contact-resting/findTouches.ts) and [playLeg](../../src/internal/staging-playing/playLeg.ts) are the callers. No branch names a motion, action, character or rig, and nothing is solved.

- `src/internal/contact-resting/countTouches.test.ts#two links count as one pair whichever of them comes first`
- `src/internal/contact-resting/countTouches.test.ts#a round that is given back leaves the others and never falls below none`
- `src/services/AutoMovieKinematicsTouchFinding.test.ts#count, keep, drop, lay, and find behave deterministically across unrelated stagings and time scales`

These cases were read. They have no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Without touches the given map returns. The public case checks this by identity in both directions.
- Direct calculation: reviewed and applied. One addition is done for each touch.
- Solving: reviewed and not applicable. Nothing is unknown.
- Decomposition: reviewed and applied. Each key is counted by itself.
- Bounds: reviewed and applied. A count never falls below zero, because a touch of an earlier leg had its round there.
- Simplification: reviewed and applied. The map is copied only when a touch is given.
- Approximation: reviewed and not applicable. The counts are whole numbers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Both callers use the same counter, and nothing is kept between calls. The counts hang on the touches of the present edition alone. An edited and restored staging therefore counts from the same begin as a fresh one. Playback does not come here, and there is no global cache.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.drop

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[withoutTouches](../../src/internal/contact-resting/withoutTouches.ts) removes from the found durations and limits whatever speaks of a moment or statement that touches have added. It compares numbers with the counts of the declared staging. A step is named by its body and the moment at which it begins, so the second part of the name is compared. The counted rounds stay.

[playLeg](../../src/internal/staging-playing/playLeg.ts) and [playLegs](../../src/internal/staging-playing/playLegs.ts) call it before they play with other touches. No branch names a motion, action, character or rig, and nothing is solved.

The case `count, keep, drop, lay, and find behave deterministically across unrelated stagings and time scales` in `src/services/AutoMovieKinematicsTouchFinding.test.ts` checks a kept and a removed bound on a person and an excavator. It has no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. The same state returns when nothing goes. No case checks that identity.
- Direct calculation: reviewed and applied. Each bound is kept or removed by three comparisons.
- Solving: reviewed and not applicable. Nothing is unknown.
- Decomposition: reviewed and applied. Each limit is judged by itself.
- Bounds: reviewed and not applicable. The operation compares whole numbers and has no search to stop.
- Simplification: reviewed and applied. The map of limits is copied at the first change and the list of durations only when one goes.
- Approximation: reviewed and not applicable. Nothing is measured.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

What still holds is handed on as the same objects. Only a bound that named an added moment or statement is found again by the next round, because other touches give that number another meaning. The answer hangs on the arguments alone, so a restored staging and a fresh one agree. Playback does not come here, and there is no global cache.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[findTouches](../../src/internal/contact-resting/findTouches.ts) finds where two links with a solid or sticking law meet in a played movement, although nothing declared it. [Clearance measuring](../../src/services/AutoMovieKinematicsClearanceMeasuring.ts) supplies the overlaps and Physics their readings. The operation decides which crossing is a new touch, which one a goal or relation explains and which one was tried already. The laws, the links and the statements decide, and no branch names a motion, action, character or rig.

The curves already give the two poses at any requested second and side. For a reported overlap the time of contact may still be unknown. The reader evaluates the posed solids to locate that crossing. [playLeg](../../src/internal/staging-playing/playLeg.ts) consumes changes to touches and releases because each can change the constraints on the leg.

- `src/internal/contact-resting/findTouches.test.ts#two stationary surfaces already touching stick once without a rebound`
- `src/internal/contact-resting/findTouches.test.ts#a slow approach keeps its impact while a stationary crossing and a graze give no rebound speed`
- `src/internal/contact-resting/findTouches.test.ts#a pair that jumps into an overlap touches nowhere, and that is told with both seconds`
- `src/internal/contact-resting/findTouches.test.ts#the same crossing at two clock scales finds one contact in either order of the law`
- `src/internal/contact-resting/stayOutside.test.ts#a back that leans into a wall stops at it over feet that stay on the ground`

These cases were read. They have no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Without a solid or sticking law the answer is empty at once. Joins, names, strikes and the written motion are made when first needed. The case `never calls write() when no stick or breaking meeting exists, and ignores multi-link stick impacts when all gaps are unavailable` counts zero writes. The case `a crossing prepares its pair once and uses each measured pose once` counts one preparation.
- Direct calculation: reviewed and applied. The measured interval and its closest second bracket the crossing before anything is searched.
- Solving: reviewed and applied. [findFirstTouch](../../src/internal/contact-resting/findFirstTouch.ts) narrows the second of the touch between a gap and an overlap. The signed gaps foretell the crossing, and four probes at most take the place of one halving.
- Decomposition: reviewed and applied. Pairs are searched apart. A body takes only its earliest new touch in a round, because everything behind that changes.
- Bounds: reviewed and applied. The bracket ends within the time tolerance with a gap within the distance tolerance. One that does not is told as `undecided` with both seconds. [TOUCHES_OF_BODY](../../src/internal/contact-resting/TOUCHES_OF_BODY.ts) allows eight rounds for each body. This limits work and follows from no spatial tolerance. What remains then is reported as an open round.
- Simplification: reviewed and applied. Touches, overlaps and pieces are indexed by their pair.
- Approximation: reviewed and applied. The search behind an overlap reads a coarse grid, cuts of both movements and the [turns of their distance](../../src/internal/contact-resting/relativeTurns.ts). A bracket has a measured gap at one end and a measured overlap at the other. A short separation between readings can escape, so the bracket alone cannot establish how many crossings occurred or that a later round will find them all. Where no opening is seen behind a known touch, no new one is laid. The measured overlap remains available to `playLeg`. A touch moves to a nearby moment only where the gap there lies within the tolerance.

The search looks only at pairs whose overlap clearance measuring reports. That bound belongs to clearance measuring.

A stuck pair with a breaking force parts at the first second at which `AutoMovieKinematicsLoadReading` finds the force over it. [partTouches](../../src/internal/contact-resting/partTouches.ts) tells an `undecided` warning for the time in which that reader bounds the force by no proof. No case covers this warning yet.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareMeetingReader](../../src/internal/contact-resting/prepareMeetingReader.ts) shares an expansion of the active laws by body and link within a touch search or an impact collection. A single requested declaration and all declarations have different entries, as do distinct signed seconds. Later declarations remain first. If both sides name one link, its first side wins. Editing the schedule or the holders starts a fresh collection.

The indexes and the gap reader live for one call, and each pair is prepared once in it. A touch that still stands is handed on as the same object with its rounds. So the next round finds it by its links and adds only new ones.

The search prepares nothing that a later reader uses. A changed touch changes the staging, and the leg is played again. There [bindClearances](../../src/internal/clearance-measuring/bindClearances.ts) recalls the distances of the pairs that did not move, and [correctSpans](../../src/internal/span-correcting/correctSpans.ts) recalls the solves with unchanged inputs through `repeatSolve`. The crossing of a pair that an edit does not touch is searched again in the edited compilation. It takes a few gap readings of one prepared pair, and proving that both movements are unchanged would need a comparison of their curves instead.

The answer hangs on the arguments, so an edited and restored staging gives the ordered touches of a fresh one. `src/internal/staging-playing/playLeg.test.ts#preserves an early touch across a retime with 2 time settings total (0 extra renew solves), while a dropped touch behind the moved moment adds 1 setting` counts the settings of a retimed leg. Playback reads the written motion and does not search. There is no global cache.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.keep

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[keepTouches](../../src/internal/contact-resting/keepTouches.ts) keeps the touches up to the first moment that has moved. Behind it a touch without a moment goes, and one with a later release loses that release. It compares seconds alone. No branch names a motion, action, character or rig, and nothing is solved.

The case `a moved moment keeps the preceding contacts in order and reopens their later releases` in `src/services/AutoMovieKinematicsTouchFinding.test.ts` moves a moment forward and backward and checks the order, the kept objects and the unchanged input. It has no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. The same list returns where no moment has moved beyond the tolerance. The case counts zero visits to the touches there and one where a move lies behind them.
- Direct calculation: reviewed and applied. The first moved moment is one minimum, and each touch is compared with it once.
- Solving: reviewed and not applicable. Nothing is unknown.
- Decomposition: reviewed and applied. All touches depend on one second alone.
- Bounds: reviewed and applied. The earlier of the old and the new second counts, so what lies between both is found anew.
- Simplification: reviewed and applied. The list is copied at the first change.
- Approximation: reviewed and applied. A move within the time tolerance keeps every touch. The kept touch can miss by what the bodies do in that time. [findTouches](../../src/internal/contact-resting/findTouches.ts) measures the distance of both frames of each kept touch in the movement that was played with it. It reports one that lies farther apart than the distance tolerance, so the difference does not pass unseen.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Kept touches are the same objects, and the input stays as it was. [playLeg](../../src/internal/staging-playing/playLeg.ts) sets the times again only when a touch goes or loses its release. The case `preserves an early touch across a retime with 2 time settings total (0 extra renew solves), while a dropped touch behind the moved moment adds 1 setting` in `src/internal/staging-playing/playLeg.test.ts` counts both.

The operation keeps nothing, so the same seconds always keep the same touches. Playback does not come here, and there is no global cache.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[layTouches](../../src/internal/contact-resting/layTouches.ts) writes found touches into a staging as moments and statements. [appendTouches](../../src/internal/contact-resting/appendTouches.ts) makes a relation for two that stick and a goal on one side of the touch plane for two solids. The injected `passes.findReads` reads the result. A touch before the leg passes with its second. The law of the meeting decides which statement is made. No branch names a motion, action, character or rig, and nothing is solved.

- `src/internal/contact-resting/layTouches.test.ts#the moments of a touch before the leg pass under the names that the laid staging gives them`
- `src/internal/contact-resting/appendTouches.test.ts#keeps the point of the other side before the plane until the way is back`
- `src/internal/contact-resting/appendTouches.test.ts#moves the joints of the side that the law lets move, and never a root`

These cases were read. They have no run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Without touches the same staging and reads return and nothing is read again. The public case checks both by identity. A touch that parts at once adds no statement, and the staging stays the same object.
- Direct calculation: reviewed and applied. Moments and statements follow from the touch.
- Solving: reviewed and not applicable. The touch is found already.
- Decomposition: reviewed and applied. A moment of a touch depends on no declared one, so it is named without them. What the declared statements read is not independent of the added ones. A goal of a touch makes its bodies wished ones, by which [prepareWishes](../../src/internal/staging-reading/prepareWishes.ts) decides the direction of every coupling. So the reads of the laid staging are found as a whole.
- Bounds: reviewed and not applicable. The operation has no search or allowance.
- Simplification: reviewed and applied. The case `laying and checking a named touch skips unused moments among %i keys` in `src/internal/contact-resting/appendTouches.test.ts` counts the key reads for 8 and 16 touches.
- Approximation: reviewed and not applicable. The frames of the touch are written as they were found.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reads go through the injected pass under the name of the staging. The [compiler](../../../compiler/src/internal/staging-compilation/registerPasses.ts) records that pass, so the same laid staging is recalled and an edited one is read once. Declared statements keep their numbers and their objects, because the added ones stand behind them.

Laying happens before the times are set. Playback reads the written motion. Nothing global is kept.

- satisfied: true
