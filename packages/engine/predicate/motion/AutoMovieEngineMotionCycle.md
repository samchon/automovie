# src/motion/AutoMovieEngineMotionCycle.ts#AutoMovieEngineMotionCycle.fromTime

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the turns before, during and after the window, the infinite period while the cycle holds and the refusals of a nonpositive frequency or an end that does not follow the start.

## @evidence contracts/development/implementation.md#principled-implementation

Turns are `offset + f (min(t, end) - start)` after the start, so the phase is their fractional part and the count the wraps through zero since the offset. `when` is the exact inverse of that line, the start for turns at or below the offset and infinity past the last turn. The two refusals are domain conditions the types cannot express.

## @evidence contracts/development/implementation.md#efficient-algorithms

Every read is constant arithmetic on captured numbers; nothing is allocated per read and no state is written.

# src/motion/AutoMovieEngineMotionCycle.ts#AutoMovieEngineMotionCycle.fromDistance

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the turns before, along and after the profile, the period `L(v) / v`, infinite at rest, the stride table's interpolation and its refusals.

## @evidence contracts/development/implementation.md#principled-implementation

Each speed-profile phase has a constant acceleration, so `ds = v dv / a`; splitting a phase where speed crosses a table row leaves pieces with `L = L0 + c v`, whose `∫ v dv / (a L)` is rearranged as `(1/a)[v0 δ / w + L0 δ^2 g(u) / w^2]`, `g(u) = (u - log1p(u)) / u^2`, evaluated by its Maclaurin series below `|u| = 1/64` so the closed form stays accurate as the slope vanishes (the constant-stride limit is `(v1^2 - v0^2) / 2 a L0`). A braking phase reads its entry speed back from its end anchor. The linear stride-speed fit is the dynamic-similarity practice of Alexander and Jayes (1983). `when` finds the phase whose accumulated turns reach the goal and bisects the monotone turns inside it to adjacent doubles with the engine's `bracketedBisection`.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation accumulates each phase's turns once. A read locates its phase by binary search and integrates only the pieces of that phase, at most one per table row. `when` adds a fixed-bound bisection of at most a few dozen halvings in one phase. Reads write no state.

# src/motion/AutoMovieEngineMotionCycle.ts#AutoMovieEngineMotionCycle.fromTurns

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states that the caller's turns, period and inverse are published with the same phase and count as the other cycles, and the conditions on the caller's functions.

## @evidence contracts/development/implementation.md#principled-implementation

It shares the one `assemble` step with the other kinds: phase as the fractional part of turns and the count from the floor of the offset, so every periodic clock in the engine reads alike, as A4's single public clock requires.

## @evidence contracts/development/implementation.md#efficient-algorithms

It wraps the caller's functions without precomputation; each read costs one call of the caller's turns plus constant work.
