# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.tieShoelace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Composes the cross, thread and cinch strokes through src/internal/textile-actions/handleTextile.ts#handleTextile with the authored anchored course, named events and decisive cinched.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTextile.tieShoelace delegates the authored two-hand strokes and contacts to handleTextile, which emits grip, transport and release declarations; the Motion compiler solves the hands and checks the declared contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanTextile.tieShoelace` crosses, threads and cinches an anchored lace by two free-end material particle grips through `crossed`, `threaded`, `cinched` and `released`, decided at `cinched`. Its test `crosses, threads and cinches an anchored lace through two grips` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.test.ts` specifies those cue times at 0.5, 0.75, 1 and 1.25 s and two hand grip contacts, and also requires that a lace with no anchored particle is refused. The function no longer reads the lace to refuse it; that refusal is owed by the Motion compiler's material-grip admission and is not yet given, so the test fails on that assertion until the compiler admits it.
