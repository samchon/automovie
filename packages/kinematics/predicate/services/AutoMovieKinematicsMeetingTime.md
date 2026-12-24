# src/services/AutoMovieKinematicsMeetingTime.ts#AutoMovieKinematicsMeetingTime.find

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

A curve of places, the speeds at both ends, the limits and the wanted time of who goes decide the second. The path runs through `findMeeting`, `joinCovers`, `coverDistance`, `isUnbounded`, `targetSpeed` and `missedMeeting` in `src/internal/moment-times`, `timesFinding`, and the readings of a cubic in geometry. None of them reads a rig, a name or an act.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

| Part | Method and source |
| --- | --- |
| Steps | conservative advancement, FCL at `ae86ecde`, `conservative_advancement_func_matrix-inl.h` 107-136 and `mesh_conservative_advancement_traversal_node-inl.h` 154-164: go on by the time in which the gap cannot close |
| Greatest distance in a time | full gain, greatest speed, full braking, Ruckig at `14c9814f`, `position_second_step1.cpp`, `time_acc0` and `time_none`, solved for the distance |
| Greatest speed of the target up to its next knot | the velocity of a cubic lies in the hull of its three control points |

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| tolerance | the caller | s | the staging |
| tolerance / 4 | a meeting counts this much early, so that this and the rounding of the times stay below the tolerance | s | every size |
| tolerance / 8 | half of it, the least step. It bounds the count of steps by 8 for each tolerance in the interval | s | every size |
| 30 halvings | what they leave of a step is below a thousandth of the tolerance for steps up to a million tolerances | 1 | every size |

For what is not reached the answer is the reading with the least distance left, beside a finding `missed` with that distance, its second and what bounds the movement. Who goes without any limit covers every distance at once, beside a finding `missing`. A meeting that opens and closes within the least step can be passed over, and the signature says so.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMeetingTime.test.ts` reads no rig. It has targets that rest, come closer, flee and cross, one and two that go, limits of speed and of its change, a speed at the contact, wanted times and a detour, each with a second by hand, and 300 targets of random cubics against a scan of all seconds with a law of the distance of its own. Targets that are never met are given with the nearest second that stands beside their finding.

- satisfied: true
