# src/motion/AutoMovieGeometryMotionKeys.ts#AutoMovieGeometryMotionKeys.select

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`select` replaces a value that is costly to solve at every pose by keys and straight lines between them. The caller supplies the poses, the solver, the distance of a value from a line, the tolerance and cheap signals of hidden events, so `src/internal/motion-keys/chooseMotionKeys.ts` knows no body, skin or unit. `packages/kinematics/src/internal/skin-keys/chooseSkinKeys.ts` calls it for the skins of a moving body and keeps the timing. The compiler reads that choice in `staging-skins/recordSkins.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. In `src/internal/motion-keys/chooseMotionKeys.ts`, `settle` checks a fresh gap's bound before reading its interior. A certified line across 65 poses requires two solves against 65 direct evaluations in `src/internal/motion-keys/solveMotionKeys.test.ts#starts no interior solve when the endpoints prove the whole line`. A span with unchanged guides and signals needs no first looks. Measurements already obtained before a split still count.
- Shape construction: Reviewed and inapplicable. The operation reads lists of numbers and builds no shape.
- Spatial queries: Reviewed and inapplicable. The search runs over an ordered list of solved poses by bisection, not over space.
- Coupling: Reviewed and applied. The cheap poses choose where to solve first, and the solved values decide the split. Neither needs a simultaneous solve.
- Numerical decisions: Reviewed and applied. A measured miss at the tolerance passes. When the sum of the miss and the bound rounds to the tolerance, `covers` subtracts the larger term from the tolerance exactly and compares the smaller with the remainder. `src/internal/motion-keys/selectMotionKeys.test.ts#never certifies a sum that rounds down to the tolerance` catches the false proof for 1 plus a quarter of an ulp. Infinity denotes an absent proof. The estimator stops refining at a sixteenth of a pose step.
- Approximation: Reviewed and applied. The measured miss at each solved pose must fit the tolerance. Between poses `certified` distinguishes proved chords from estimates. For a requested pose `read` uses the generating law on every unproved chord.

  - Proof: The caller bounds the departure from the chord of each gap. The norm of the difference of two straight lines is convex, so its maximum on that gap is at an end. `judge` adds the larger endpoint miss to the gap bound. Where the gap alone fits, it keeps the worse endpoint if necessary, even on a rounded tie or at the finest step. When subdividing, `limit` checks both endpoints before using a cached bound. An enclosing bound can justify a further probe but cannot certify a different chord. Constant guides and signals can leave a line unproved with just two solves. A line receives `certified` only if every gap fits.
  - Estimate: without a bound the bend of the solved values decides, and `certified` is false. The estimate used to count half of the bend where the ends of a gap have one value, although two opposite turns there reach the whole. It now counts the whole bend for such ends, for turns that oppose each other and for a gap whose bend is known at one end only. One extra `miss` compares the turns, and only where the gap would settle otherwise.
  - Signals: `hidden` looks for excursions outside the range of the gap ends. When the guides are constant, `firstLooks` now checks the signal rows before treating the span as still. `src/internal/motion-keys/selectMotionKeys.test.ts#solves a signalled excursion even when the guiding coordinates are constant` checks the peak at pose 5 and the lines on both sides. A proved gap skips this search.

A value that wavers and returns to its line at every solved pose bends nothing, so no estimate can see it. It is no longer passed off as proved, and a bound finds it. A jump whose two sides bend the same way can also exceed the estimate.

`src/internal/motion-keys/selectMotionKeys.test.ts#proves a moving bow inside one step with no bend visible at its ends` uses the quadratic 4x(1−x). The error on [a,b] is 4(x−a)(b−x), at most (b−a)². The old one-step estimate skipped its peak. The new choice bisects while the bound shrinks. For 2, 4, 8 and 16 equal chords, it needed exactly 3, 5, 9 and 17 solves. A tighter request stopped at 17 with every line unproved. A constant unusable bound on 65 poses still took 65 solves. `#never certifies a sum that rounds down to the tolerance` now also requires a proved split. These two regressions failed before the correction. All 21 serial cases then passed, including the wave invisible at the first looks.

Where `bound` is Infinity, an accepted line can miss the tolerance. `certified` reports the missing proof. `chooseSkinKeys.ts` supplies a finite bound when every dependency in `IModelSkin.depends` stays constant throughout the gap, including the wearer, garments and obstacles for a fitted layer. The bound then covers rounding of the measure. No corresponding bound covers a moving contact or a general caller-supplied value.

In [the reader controls](../../src/motion/AutoMovieGeometryMotionKeys.test.ts), the law 4x(2−x) has identical end values and a peak of 4. With constant guides the selector keeps only the ends. `read` returns the actual peak, calls the law on both sides outside the domain and never blends on this line. Negative, infinite and NaN bounds authorize no interpolation. These guarantees require the original ordered keys, blend and solver. A raw blend can still miss a moving contact as [the folded tube](../../../kinematics/src/internal/skin-keys/chooseSkinKeys.test.ts) demonstrates. Kinematics can request that point from the live rig before playback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call owns its solved values, misses, bends, leaps and bounds, and releases them when it returns. No pose is solved twice, and values behind the last key are dropped as soon as it is given. A gap asks its bound once and compares its turns once while its neighbours stay the same. The gaps in which no signal stirs are remembered, so each is searched once. Whether a line is proved follows from the judgement that accepted it, and no miss is measured again for it. A changed list of poses needs a new call, which starts empty. No store outlives a call.

- satisfied: true

# src/motion/AutoMovieGeometryMotionKeys.ts#AutoMovieGeometryMotionKeys.solve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`solve` gives the keys of `select` for a solver that answers with a promise. The caller supplies the poses, the solver, the measure of a miss, the tolerance and how many solves may be open at once. It receives each key in order as soon as nothing can change it. `src/internal/motion-keys/solveMotionKeys.ts` drives the same `chooseMotionKeys`, so there is one law of choice.

The function starts no thread and no process. The solver can supply a surface, a field or a single number. Geometry owns the general sampler. The caller owns motion compilation. `src/internal/motion-keys/solveMotionKeys.test.ts` uses plain numbers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed, with a cost. `ahead` now withholds guesses inside a span until `settle` checks a supplied endpoint bound. With eight lanes, `src/internal/motion-keys/solveMotionKeys.test.ts#starts no interior solve when the endpoints prove the whole line` observed five solves before the change and two after it, against 65 direct solves. On unproved spans the backlog can still hold as many guesses as there are lanes. A guess that nothing requests may cost a solve.
- Shape construction: Reviewed and inapplicable. No shape is built.
- Spatial queries: Reviewed and inapplicable. No place is searched.
- Coupling: Reviewed and applied. The choice receives one value at a time in its own order, so the order in which the lanes finish cannot change a key.
- Numerical decisions: Reviewed and applied. This function decides nothing about a value, and the generator is the one of `select`.
- Approximation: Reviewed and applied. `src/internal/motion-keys/solveMotionKeys.test.ts#solves for a shrinking bound between pictures even when every picture is zero` uses four quadratic arches. The former choice kept only the two ends. Eight lanes now give the same nine keys as the serial solver in nine solves, including all four peaks. On each half step the maximum chord error is 0.25 before rounding, below 0.26. The caller supplies that bound. An arbitrary solver can give identical samples and still exceed tolerance between them. Such lines remain unproved without a bound. [The serial and parallel control](../../src/motion/AutoMovieGeometryMotionKeys.test.ts) reads six poses in arbitrary order. Both choices use two stored values, four calls to the generating law and zero blends. The asynchronous law recovers the peak between identical ends too.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A value solved early is used when the choice asks for its pose and is not solved twice. Guesses behind a key are released with it, and all of them when the call ends or fails. `src/internal/motion-keys/solveMotionKeys.test.ts#completed guesses stay bounded while the first key is pending` limits retained guesses while the first value stalls. All 14 asynchronous cases passed locally.

- satisfied: true

# src/motion/AutoMovieGeometryMotionKeys.ts#AutoMovieGeometryMotionKeys.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry reads the value at a pose from the ordered keys of `select` or `solve`. The caller supplies the straight blend measured during selection and the original solver. The reader knows the incoming chord of each key and needs no rig, clock or particular value type. A synchronous law can answer directly and an asynchronous law can return its promise.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. [readMotionKeys](../../src/internal/motion-keys/readMotionKeys.ts) finds the first key at or beyond the pose by binary search. An exact match requires neither solve nor blend. In `src/motion/AutoMovieGeometryMotionKeys.test.ts#an empty choice does no work until a pose is asked for`, both selectors must skip all solves on empty input. The empty array comparison retains the numeric key type. Reading pose 3 directly and pose −2 asynchronously must call the law once each in that order, return 6 and −4 and never blend.
- Shape construction: Reviewed and inapplicable. The reader only selects values or invokes the supplied functions.
- Spatial queries: Reviewed and inapplicable. The search orders one scalar coordinate.
- Coupling: Reviewed and applied. Each query depends on at most two adjacent keys. It never starts the solver and the blend together.
- Numerical decisions: Reviewed and applied. Equality uses the stored coordinate without snapping. Only the right key can certify the incoming interval. The blend must use the arithmetic covered by the caller's bound.
- Approximation: Reviewed and applied. [The quadratic control](../../src/motion/AutoMovieGeometryMotionKeys.test.ts) compares 65 queries against 4x(1−x). At tolerance 0.26 three stored answers and 62 blends take zero additional solves against 65 direct solves. At 1/1024 all 16 lines remain unproved. The same requests take 17 stored answers, 48 solves and no blends. An outside pose also takes exactly one solve at the requested coordinate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The choice already stores the ordered coordinates and certificates. Each read uses logarithmic comparisons and constant extra space without building an index or retaining a result. The caller supplies the matching keys and law after each edit or undo. No previous query can supply a stale answer. [The edit and undo case](../../src/motion/AutoMovieGeometryMotionKeys.test.ts) changes the middle of three chords. Only the new unproved interval calls the law, once. Both neighbours and the restored middle take zero solves.

- satisfied: true

# src/motion/AutoMovieGeometryMotionKeys.ts#AutoMovieGeometryMotionKeys.describe

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`describe` returns the text of `chooseMotionKeys`, by which a store can tell whether a kept choice still follows the present law. Both `select` and `solve` choose by that function, so one text answers for both. Only the owner of the law can name it. Geometry keeps no choice itself, and the store with its key belongs to whoever keeps one.

Nothing enters, so the text is the same for every kind of value. A store that is already keyed by the version of the whole program needs no second name. One that outlives a build has this one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The text is returned as it stands. Nothing is parsed or hashed.
- Shape construction: Reviewed and inapplicable. The result is a string.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and corrected. Two bisections used to lie outside the function, so an edit of either could have changed a choice without changing the text. Everything that decides now lies inside it, the search of the signals included.
- Numerical decisions: Reviewed and inapplicable. No number is compared.
- Approximation: Reviewed and inapplicable. The text names the program and not its meaning. Two builds of one source can differ in it, which costs a new choice and never a wrong one. The `miss`, the tolerance, the signals and the bound belong to the caller, and a store names them itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call reads the text of the loaded function and keeps nothing. The text changes only with the program, so nothing can become stale.

- satisfied: true
