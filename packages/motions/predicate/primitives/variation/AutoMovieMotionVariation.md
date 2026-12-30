# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.offPlace

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States the meant frame, how far habit and chance each miss it along its axes and the key, and declares drawn numbers that the compiler draws under a manner. Habit draws once per body and chance per occurrence, each with mean 0 and the authored law, deviation and bound (`AutoMovieMotionVariation.ts:24-29,59-75,132-136`). The spread excludes `lognormal`. An absent axis or kind of miss declares no draw.

`AutoMovieMotionVariation.test.ts` checks a normal x habit and an even x and normal z chance (`AutoMovieMotionVariation.test.ts:86-87,268-274`) and plays the greatest miss, a repeating habit, differing chance, absent axes and unchanged draws beside an empty frame. Its `withStageCompiler.replay` case compares the positions of habit and of chance for seeds 7 and 19 in a fresh session (`internal/test/staging/withStageCompiler.ts:27-31`, called at line 350 of the test). `executable/cases/staged/variationCases.test.ts` compares skill levels, and its blow case replays the same two seeds of a chance draw. The suite previously passed 26/26 in a local run; the strike and gait cases of `variationCases.test.ts` passed a local run (4/4 with the six-play case) which predates later Kinematics changes.

Earlier CI passed all 36 cases in the two cited Motions test files. These were the 24 primitive cases and 12 staged cases before the expanded checks.

`AutoMovieMotionVariation.test.ts:712-751` changes one place key while preserving the spread, body names and other arm's target. The same habit key gives different offsets on the two arms. For both habit and chance, the second arm keeps its exact offset as the first key changes. Two chance draws fell within the combined 2 mm targeting tolerance, so the comparison uses a third key and requires a distinguishable change. Both cases previously passed with fresh replay of seeds 7 and 19.

The isolated habit and chance comparisons at `AutoMovieMotionVariation.test.ts:712-751` previously passed with the other placements, both seed replays and the staged skill levels. In an earlier run, Vitest passed 33 primitive cases and the two place-key cases and 12 staged cases. Together the selections covered all 47 cases in the two files.

A variable frame can now be reused through `sharedFrame` by a path and a relation. The earlier independent arm draws do not establish the local displacement of those two uses or their independence from a second frame with equal settings.

- satisfied: false

# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.offMoment

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

States the planned moment, how many seconds habit and chance each miss it and the key, and declares two moments with drawn offsets, `<id> by habit` counted from the plan and `id` from it. Each draw carries mean 0 and the authored law, deviation and bound. An absent kind contributes a zero offset (`AutoMovieMotionVariation.ts:96-106,132-136`).

`AutoMovieMotionVariation.test.ts` reads which draws are declared and plays the greatest miss, a repeating habit and differing chance, replaying seeds 11 and 19 of each in fresh sessions (`withStageCompiler.ts:27-31`, called at line 377 of the test). `AutoMovieMotionVariation.test.ts:381-415` supplies even habits with keys `a`, `a`, `b` on two bodies. It checks same-key repetition, distinct offsets for the other key and body, the bound and fresh replay of seeds 7 and 19. The reordered cut case uses raw occurrence draws (`AutoMovieMotionVariation.test.ts:47-82`). `variationCases.test.ts` compares skill levels and checks that nobody in a crowd moves together with another. The suite passed 26/26 in an earlier local run; a later filtered run passed 3 selected cases of 27.

Earlier CI passed all 36 cases in the two cited Motions test files. These were the 24 primitive cases and 12 staged cases before the expanded checks.

`AutoMovieMotionVariation.test.ts:753-793` changes only the first chance key beside a second moment with the same plan. Only the first arrival changes. When the manner selects the first moment alone, the second returns to its planned second and the first keeps its exact draw. The bounds and fresh replay of seeds 7 and 19 passed in earlier checks.

The fresh chance-key comparisons, habit checks and bodyless plan all previously passed alongside the staged crowd check. In an earlier run, Vitest passed 33 primitive cases and the two place-key cases and 12 staged cases. Together the selections covered all 47 cases in the two files.

The prior two-seed checks predate the current consumers of shifted instants. Verify the habit and occurrence offsets separately, the unchanged plan for later moments and the named failure for an ambiguous body on this revision.

- satisfied: false

# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.manner

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Passes id, body, seed, `of`, `values`, `shift` and the interval of `during` into one manner statement; the draws and their scope are the compiler's.

`AutoMovieMotionVariation.test.ts` plays two seeds, a finite `during`, ids omitted from `of`, an unknown id reported as a finding, table `values` with and without `of`, `shift.place` and `shift.time`, `shift.place` on course and cycle footholds, `shift.free` against rest inside and outside its interval, and `shift.place` in a turned frame with an unselected reach left unchanged. The reordered cut test repeats base seed 7 in one session and compares it to 19 (`AutoMovieMotionVariation.test.ts:47-82`). Bodyless moments are selected by id in lines 354-377 and `executable/cases/staged/variationCases.test.ts:362-381`. `AutoMovieMotionVariation.test.ts:381-415` checks a separate occurrence draw with seed 5 outside both selections. It keeps the same non-mean value through fresh replay with manner seeds 7 and 19.

`AutoMovieMotionVariation.test.ts:417-460` checks table selection at the start, inside and at the excluded end of a finite window. A separate free-shift case compares samples with rest and replays two seeds. `AutoMovieMotionVariation.test.ts:485-523` reverses the manners and the goals independently. The first manner supplies the disputed place with `ambiguous`. The first goal sets the shared time shift, with `conflict` only for unequal shifts. Equal hard bounds keep the stated second.

The suite passed 26/26 in an earlier local run; a later filtered run passed 3 selected cases of 27.

An earlier local run passed all 12 staged cases in `variationCases.test.ts`. A later variation check reached the 45 s local limit. Three selected variation cases previously passed. That selection does not verify the expanded suite.

Earlier CI passed all 36 cases in the two cited Motions test files. These were the 24 primitive cases and 12 staged cases before the expanded checks.

`AutoMovieMotionVariation.test.ts:753-793` selects a draw with its own seed of 5. Its non-mean value repeats under seeds 7 and 19 while the selected chance draw changes. This previously passed locally. Lines 795-831 passed. The compiler reported `ambiguous` on both bounds of each bodyless per-body draw, including zero deviation and zero bound. At the end of staging the lift used the table row for an open interval and the fallback for an explicit end.

`AutoMovieMotionVariation.test.ts:833-862` uses a 0.2 m slider and compares positions at the start, midpoint and end within 1 mm. A selected point path moves 40 mm, while a selected surface course over the same patch stays on its original line. In an earlier run, Vitest passed 33 primitive cases and the two place-key cases and 12 staged cases. Together the selections covered all 47 cases in the two files.

`AutoMovieMotionVariation.test.ts` checks a route displaced by 40 mm and an unrelated route, a fixed instant with an event and the shared instant of a condition or manner. A fixed second reports `conflict` and the event reports `unsupported`. Neither instant moves. The three cases previously passed.

For adjacent and overlapping wishes, the first trial incorrectly expected a new offset inside a continuous hold. `drawManner.ts` joins those intervals and keeps the offset zero when they cross the draw boundaries. The four cases now compare windows inside and around the wishes, checking both protected joints and joint rates at the joins. In the larger window the free joint changes with the seed. Fresh sessions for seeds 7 and 19 passed in earlier checks.

`readShared` now selects values in the owning scope. The earlier free-shift cases cannot establish selection of repeated shared values, independent occurrences, shifted opponents or exact seed replay through the current callers.

- satisfied: false
