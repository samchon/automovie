# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.find

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`contact-resting/findTouches.ts` reads the staging's meeting laws, goals and active relations, the played pieces, clearance measurements and impact events. Prior touches, round counts and the played extent of each body determine which candidates can advance the plan.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`listCrossings` brackets a measured overlap through `findFirstTouch`, which uses bisection and a safeguarded secant step. It can return null for an unknown gap or an unresolved separation. For a solid meeting the filter compares normal approach speed in metres per second with `tolerance.distance` in metres. Specify a speed criterion with consistent units and verify slow crossings under changes of the time scale.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The movement writer is lazy and local to one search. For a breakable sticking contact, `partTouches` calls `LoadReading.over`, where `findLoadOver` uses `seenSeconds` to include picture times every 1/30 s. Derive the force checks from changes in the motion and the requested accuracy.

`listMissed` forwards a failed `frameMotion` reading to the reporting pass. The failure branches in `listArrivals` and `listMet` return empty candidate lists without forwarding those findings. Preserve the failure details when a contact cannot be evaluated and check them separately from a measured miss.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [two staging inputs](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsTouchFinding.test.ts#L85-L97) contain only two instants. The [empty result assertion](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsTouchFinding.test.ts#L131-L149) exercises the return before any meeting search. Check actual solid and sticking meetings, ordering, missing observations and the resulting rounds on unrelated moving rigs with different scales and orientations.

- satisfied: false

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.lay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The caller supplies the earlier reading, leg and named touches. The staging supplies meeting laws, addresses, moments and a time tolerance. Each touch supplies its pair of frames and the times at which they meet and part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`appendTouches` records a solid impact or a stick lasting at most the declared time tolerance without a relation. A longer or open-ended stick adds a relation after the declared statements, reusing known moments or appending new ones. `layTouches` records added moments through the leg start as passed and recomputes dependencies when the staging changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

`contact-resting/appendTouches.ts` skips an address that fails to resolve to a meeting. If no relation was added, `layTouches` can then return success with the original reading. The compiler's `carryTouches` remaps bodies but does not check meeting addresses. Establish that all carried meetings resolve in the next reading or report an unresolved address alongside the remaining touches.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [lay checks](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsTouchFinding.test.ts#L86-L101) use empty touch lists outside the time-scale loop and check staging and read identity. Exercise nonempty lists containing an impact and a lasting stick. Compare the appended relations, moments, passed times and dependency rows on different stagings.

- satisfied: false

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.keep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The decision reads only the caller's old and new moment times, number of declared moments, time tolerance and each touch's moment, start and release. Frame geometry does not enter the decision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`keepTouches` treats a missing time represented by NaN as infinity. Among moments shifted by more than the tolerance, it takes the earliest old or new time. It removes later unanchored touches and clears later release times on surviving touches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The function scans the declared prefix once and applies the resulting boundary in touch order. It returns the original list if every entry survives unchanged. Only a changed release needs a new touch record. The requested pruning leaves later unanchored contacts for rediscovery.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [retiming checks](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsTouchFinding.test.ts#L35-L82) scale both times and tolerance by 0.1 and 10. They check that the shifted plan retains just the named contact and clears its release. The [compiler cases](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/compiler/src/internal/staging-compilation/keepTouches.test.ts#L16-L30) check list identity within tolerance and for two absent times, then compare the exact surviving entries for a shift in either direction and for a disappearing moment.

- satisfied: true

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.count

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Each counter depends on the meeting address, two body and link numbers, the previous count and the caller's increment or decrement. Contact times and transforms play no role.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`touchKey` sorts the two body and link strings lexically and appends the meeting address. `countTouches` applies the signed unit change for every occurrence in input order, starting missing keys at zero and preventing negative round counts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

An empty list returns the input map. For a nonempty list the function copies the map once and updates just the requested keys. The zero lower bound implements the rule for returning rounds from earlier legs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [counter test](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsTouchFinding.test.ts#L35-L58) checks two increments and the zero floor for one key. The loop changes time fields that the function never reads. Reverse the pair and vary the meeting and link numbers to check that only matching keys share counts.

- satisfied: false

# src/services/AutoMovieKinematicsTouchFinding.ts#AutoMovieKinematicsTouchFinding.drop

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The declared staging gives the counts of moments and statements. The pass state supplies the duration references, step keys and limits to filter. The operation reads no rig or contact geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`withoutTouches` keeps a duration when both endpoints and its statement fall below the corresponding declared counts. It discards limit groups whose key's second component is outside the moment list and applies the same duration filter within the other groups.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The filtered duration array and limit map belong to the returned pass state. Other fields, including the round counters, retain their original references. The discarded requests belong to synthetic indices that a new set of touches can reuse.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [drop checks](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsTouchFinding.test.ts#L86-L129) use the same two-instant declaration shape on both rigs outside the time-scale loop. The synthetic bound changes the statement and end moment together. Counts, one group's length and one round value cannot establish which bound survived. Vary the references independently and compare exact retained entries for different declaration sizes.

- satisfied: false
