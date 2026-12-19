# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.doubleScull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares a two-rower double scull through aquaticDoubleScull, returning the bow and stroke rider operations from AutoMovieMotionHumanAquaticCrew.prepareScull together with shared catch, extraction and nextCatch cue records.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

aquaticDoubleScull builds the crew by calling AquaticCrew.prepareScull, whose aquaticCrewRower helper only writes ride, trunkLean and gripOn declarations from hull sites and cited SCULL lean data, then emits literal cue indices from the authored stroke number; no rowing motion is computed here, and the compiler resolves the operations when compiled.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Two public SDK tests in `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.test.ts` cover `AutoMovieMotionHumanAquatic.doubleScull`: `shares one placed stroke cue track while each rower keeps their own station` verifies both rowers' performers, seat ride, stretchers, two handle grips at catch, contiguous trunk phases and the selected stroke's catch/extraction/nextCatch cues shared on the hull; `follows the authored stroke, hull stations and interval options` verifies a later stroke shifts cue indices, renamed hull, performers and instants rewrite station targets and phase names, and repeated calls replay identically.
