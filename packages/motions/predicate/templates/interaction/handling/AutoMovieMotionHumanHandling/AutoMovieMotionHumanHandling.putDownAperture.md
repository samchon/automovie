# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownAperture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held prop passing through a receptacle's approach sites, aperture and insertion sites in order onto its mount seat, with phase stops and custody placement stages.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/put-down/prepareHumanPutDownAperture.ts#prepareHumanPutDownAperture`, which only maps authored site names to named stop records, aimed frame-length phases and custodyPlace stage declarations bound to `PUT_DOWN`. The Motion compiler solves the passage, seating and hand release.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanHandling.putDownAperture` keeps its promise: Motion template. It composes a held prop passing through a receptacle's approach sites, aperture and insertion sites in order onto its mount seat, with phase stops and custody placement stages. The namespace SDK cases in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/bringFeatures.ts` (bringFeatures, handling-bring-needle-tips) and `packages/motions/src/executable/cases/feature/carrierTakeFeatures.ts` (handling-take-from-carrier) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
