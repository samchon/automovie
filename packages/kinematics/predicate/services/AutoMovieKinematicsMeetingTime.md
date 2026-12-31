# src/services/AutoMovieKinematicsMeetingTime.ts#AutoMovieKinematicsMeetingTime.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Finds the earliest second of an interval at which one or two movers with limits can have covered the distance to a target, by [findMeeting](../../src/internal/moment-times/findMeeting.ts). It knows places, speeds and seconds alone: no rig, link, statement or action enters, and `props.target` is the only source of the target.

Two shipped callers demand it on unlike questions. [meetTarget](../../src/internal/contact-resting/meetTarget.ts) asks when a frame of one body reaches a point of another body, or when two bodies that both go meet. [meetGap](../../src/internal/contact-resting/meetGap.ts) asks when what lacks of a distance or an angle between two frames is covered by joints or by a wanted time, and hands several such questions to [commonArrival](../../src/internal/contact-resting/commonArrival.ts).

The unmet constraint is the second at which the target law and the distance law cross. No pose is solved and nothing is simulated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A standing target is read at the opening and once behind it, then kept (`standing` in `findMeeting`). A span that `enclose` puts out of reach is neither stepped through nor halved. The target is read inside a span only where `enclose` does not exclude it, and a reading taken by halving serves the next pass without a second read (`pending`).
- Direct calculation: reviewed and applied. [standingMeeting](../../src/internal/moment-times/standingMeeting.ts) inverts the active distance law of a standing gap, and [readyMeeting](../../src/internal/moment-times/readyMeeting.ts) gives the seconds at which that law jumps.
- Solving: reviewed and applied. The one unknown is the second of the crossing with a moving target, whose law is only known by asking. The secant with halved stale weights finds it inside a bracket whose one end is feasible and whose other end is not. A secant that leaves the bracket or overflows gives way to the middle, so the bracket always narrows.
- Decomposition: reviewed and applied. The distance that each mover covers (`coverDistance`) is separate from their sum (`joinCovers`), from its upper bound (`maxMeetingCover`) and from the search.
- Bounds: reviewed and applied. The refinement stops at a quarter of the tolerance. Without a tolerance it stops at four steps of the larger second of the bracket, `4 * Number.EPSILON * Math.max(|low|, |high|)`, where two probes no longer have different seconds to tell apart, and it also stops when no second lies between both ends. A step that does not advance the second is refused with a finding. Halving an unexcluded span stops at a quarter of the tolerance and takes at most `ISOLATION_READS` readings in one search.
- Simplification: reviewed and applied. `cutCursor` passes over the sorted cuts once, the next jump is kept while the speed of the target stays the same, and a whole window that was not excluded is not asked for again.
- Approximation: reviewed and applied. A moving target is read at even steps. Where `enclose` leaves a span open, it is halved with the earlier half first, and a second in reach ends every later half. A half that stays open at the narrowest width or past the readings, and every span without `enclose`, is told as undecided when `certify` is set and no meeting follows, never as missed. The returned second is always one at which the original laws were read and the gap was covered.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call answers one question from its arguments and keeps nothing: `findMeeting` has no module state, cache or `WeakMap`. An edited and restored question therefore gives the same answer and the same findings in the same order. The callers reuse the parts of the owner instead of repeating them: `commonArrival` takes `joinCovers`, `maxMeetingCover` and `readyMeeting` from `moment-times`.

Meetings are found while a staging is compiled. The seconds are written into the schedule, so playback finds none.

- satisfied: true

# src/services/AutoMovieKinematicsMeetingTime.ts#AutoMovieKinematicsMeetingTime.IProps.enclose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller that knows how its target moves gives a lower bound of the distance over a whole span, or `null` where it has none. The search never learns what the target is.

- [meetTarget](../../src/internal/contact-resting/meetTarget.ts) supplies it from [encloseTargetGap](../../src/internal/contact-resting/encloseTargetGap.ts) for a point on the root link of a body that is neither carried, parted nor repeating and whose curves cover the interval. Where one of these fails it supplies none, and the search steps.
- [findMeeting](../../src/internal/moment-times/findMeeting.ts) reads it in `excludes`.
- [commonArrival](../../src/internal/contact-resting/commonArrival.ts) reads it in `excludesSpan` for several questions at once.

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

The changed stopping bound of the refinement does not enter any of these steps.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`encloseTargetGap` collects the pieces, their knots and the arm once for one meeting and returns a function that only reads them. That function lives as long as the question, so a changed movement prepares its own. It keeps no global cache, and playback asks for none.

`findMeeting` tries the window up to the next cut once: where the next step ends at that cut it does not ask again.

- satisfied: true
