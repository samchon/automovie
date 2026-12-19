# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownAperture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held prop passing through a receptacle's approach sites, aperture and insertion sites in order onto its mount seat, with phase stops and custody placement stages.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/put-down/prepareHumanPutDownAperture.ts#prepareHumanPutDownAperture`, which only maps authored site names to named stop records, aimed frame-length phases and custodyPlace stage declarations bound to `PUT_DOWN`. The Motion compiler solves the passage, seating and hand release.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.putDownAperture: Motion template. It composes a held prop passing through a receptacle's approach sites, aperture and insertion sites in order onto its mount seat, with phase stops and custody placement stages. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling putDownAperture refuses an unstaged receptacle") calls the template on the shared fixture, which stages no prop, with params cast past their type: a `sword` seated by the right hand onto a `scabbard`'s `seat` through its `mouth`. It checks only that the result is a failure with a non-empty finding path, not which parameter is refused. A successful insertion is unmeasured.
