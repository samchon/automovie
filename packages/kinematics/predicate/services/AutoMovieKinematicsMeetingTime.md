# src/services/AutoMovieKinematicsMeetingTime.ts#AutoMovieKinematicsMeetingTime.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Finds the earliest second of an interval at which one or two movers with limits can have covered the distance to a target, by [findMeeting](../../src/internal/moment-times/findMeeting.ts). It knows places, speeds and seconds alone: no rig, link, statement or action enters, and `props.target` is the only source of the target.

Two shipped callers demand it on unlike questions. [meetTarget](../../src/internal/contact-resting/meetTarget.ts) asks when a frame of one body reaches a point of another body, or when two bodies that both go meet. [meetGap](../../src/internal/contact-resting/meetGap.ts) asks when what lacks of a distance or an angle between two frames is covered by joints or by a wanted time, and hands several such questions to [commonArrival](../../src/internal/contact-resting/commonArrival.ts). `meetTarget.test.ts` covers a box that goes to a cart and a frame on hinges, and `meetGap.test.ts` a distance, joints of one body and two coupled units.

The unmet constraint is the second at which the target law and the distance law cross. No pose is solved and nothing is simulated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A standing target is read at the opening and once behind it, then kept (`standing` in `findMeeting`). A span that `enclose` puts out of reach is not stepped through. `src/services/AutoMovieKinematicsMeetingTime.test.ts#a stationary gap over %i seconds takes a bounded number of readings` counts the first, and `#enclose handles mixed null and certified spans across cuts without duplicate checks and preserves restore parity` shows no reading inside the second.
- Direct calculation: reviewed and applied. [standingMeeting](../../src/internal/moment-times/standingMeeting.ts) inverts the active distance law of a standing gap, and [readyMeeting](../../src/internal/moment-times/readyMeeting.ts) gives the seconds at which that law jumps.
- Solving: reviewed and applied. The one unknown is the second of the crossing with a moving target, whose law is only known by asking. The secant with halved stale weights finds it inside a bracket whose one end is feasible and whose other end is not. A secant that leaves the bracket or overflows gives way to the middle, so the bracket always narrows.
- Decomposition: reviewed and applied. The distance that each mover covers (`coverDistance`) is separate from their sum (`joinCovers`), from its upper bound (`maxMeetingCover`) and from the search.
- Bounds: reviewed and applied. The refinement stops at a quarter of the tolerance. Without a tolerance it stops at four steps of the larger second of the bracket, `4 * Number.EPSILON * Math.max(|low|, |high|)`, where two probes no longer have different seconds to tell apart, and it also stops when no second lies between both ends. A step that does not advance the second is refused with a finding.
- Simplification: reviewed and applied. `cutCursor` passes over the sorted cuts once, the next jump is kept while the speed of the target stays the same, and a whole window that was not excluded is not asked for again.
- Approximation: reviewed and applied. A moving target is read at even steps. A meeting that opens and closes between two of them is told as undecided when `certify` is set and `enclose` did not exclude the span, never as missed. The returned second is always one at which the original laws were read and the gap was covered.

Existing cases that detect a break: `#moving-target crossing refinement stops at tolerance/4 instead of 1e-12 while preserving feasibility and tighter controls` and `#refines convex moving-target crossings within tolerance/4 while distinguishing sampled bracket from global certification`. No case counts the probes of a meeting without a tolerance, or has a distance that overflows at one end of the bracket. Both belong to the test stage. The cases have not run on the present refinement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call answers one question from its arguments and keeps nothing: `findMeeting` has no module state, cache or `WeakMap`. An edited and restored question therefore gives the same answer and the same findings in the same order. The callers reuse the parts of the owner instead of repeating them: `commonArrival` takes `joinCovers`, `maxMeetingCover` and `readyMeeting` from `moment-times`.

Meetings are found while a staging is compiled. The seconds are written into the schedule, so playback finds none. `src/services/AutoMovieKinematicsMeetingTime.test.ts#preserves ordered target warnings on success and error, and returns the feasible bracket endpoint when an interior probe fails` holds the order of the findings. It has not run on the present refinement.

- satisfied: true

# src/services/AutoMovieKinematicsMeetingTime.ts#AutoMovieKinematicsMeetingTime.IProps.enclose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller that knows how its target moves gives a lower bound of the distance over a whole span, or `null` where it has none. The search never learns what the target is.

- [meetTarget](../../src/internal/contact-resting/meetTarget.ts) supplies it from [encloseTargetGap](../../src/internal/contact-resting/encloseTargetGap.ts) for a point on the root link of a body that is neither carried, parted nor repeating and whose curves cover the interval. Where one of these fails it supplies none, and the search steps.
- [findMeeting](../../src/internal/moment-times/findMeeting.ts) reads it in `excludes`.
- [commonArrival](../../src/internal/contact-resting/commonArrival.ts) reads it in `excludesSpan` for several questions at once. The questions of `meetGap` supply none today, so only its tests reach that branch.

Nothing in the contract or in these callers names an action, a rig or a body.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. It is asked only for a moving target, first for all of the time that is left and then up to the next cut. A standing target never asks for it.
- Direct calculation: reviewed and applied. `encloseTargetGap` bounds a cubic by its ends and the roots of its derivative on each axis, and the distance from a point to the resulting box less the length of the arm bounds the gap. No second is sampled.
- Solving: reviewed and not applied. The extrema are roots of a quadratic, so no iteration is needed.
- Decomposition: reviewed and applied. Each axis is bounded alone. The arm of the point turns with the link and enters as its length, which bounds it for every attitude.
- Bounds: reviewed and applied. The bound is lowered by 64 machine epsilons of the largest magnitude that enters it, and `maxMeetingCover` is raised by as much, so rounding cannot exclude a meeting. The comparison is strict.
- Simplification: reviewed and applied. The caller hands over the knots of its curves as `cuts`, so each window lies in one cubic and its box is narrow.
- Approximation: reviewed and applied. A box around a curve is larger than the curve and can only make the bound lower. A bound that excludes nothing, and `null`, both lead back to the original law, and the answer is then undecided instead of missed.

`src/internal/contact-resting/meetTarget.test.ts#meetTarget certifies unreachable cubic moving targets in O(1) reads and reports undecided when uncertified` holds the first caller to this, and `src/internal/contact-resting/meetGap.test.ts#commonArrival distinguishes narrow moving overlap, certified standing exclusion and boundary ties` the second. The changed stopping bound of the refinement does not enter any of these steps. The cases have not run on the present source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`encloseTargetGap` collects the pieces, their knots and the arm once for one meeting and returns a function that only reads them. That function lives as long as the question, so a changed movement prepares its own. It keeps no global cache, and playback asks for none.

`findMeeting` tries the window up to the next cut once: where the next step ends at that cut it does not ask again. `src/services/AutoMovieKinematicsMeetingTime.test.ts#each of %i unresolved windows asks for its enclosure once` counts that, and has not run on the present source.

- satisfied: true
