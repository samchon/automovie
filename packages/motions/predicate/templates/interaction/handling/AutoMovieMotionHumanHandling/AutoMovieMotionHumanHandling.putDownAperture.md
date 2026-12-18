# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownAperture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held prop passing through a receptacle's approach sites, aperture and insertion sites in order onto its mount seat, with phase stops and custody placement stages.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/put-down/prepareHumanPutDownAperture.ts#prepareHumanPutDownAperture`, which only maps authored site names to named stop records, aimed frame-length phases and custodyPlace stage declarations bound to `PUT_DOWN`. The Motion compiler solves the passage, seating and hand release.
