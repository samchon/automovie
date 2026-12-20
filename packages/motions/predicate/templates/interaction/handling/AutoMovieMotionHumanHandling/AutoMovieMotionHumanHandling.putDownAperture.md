# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownAperture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The grip takes a prop through the authored approach, aperture and insertion sites before mounting it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanHandling.putDownAperture binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The grip takes a prop through the authored approach, aperture and insertion sites before mounting it. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling putDownAperture refuses an unstaged receptacle") calls the template on the shared fixture, which stages no prop, with params cast past their type: a `sword` seated by the right hand onto a `scabbard`'s `seat` through its `mouth`. It checks only that the result is a failure with a non-empty finding path, not which parameter is refused. A successful insertion is unmeasured.
