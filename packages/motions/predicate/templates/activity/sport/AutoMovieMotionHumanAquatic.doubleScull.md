# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.doubleScull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares a two-rower double scull through aquaticDoubleScull, returning the bow and stroke rider operations from AutoMovieMotionHumanAquaticCrew.prepareScull together with shared catch, extraction and nextCatch cue records.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

aquaticDoubleScull builds the crew by calling AquaticCrew.prepareScull, whose aquaticCrewRower helper only writes ride, trunkLean and gripOn declarations from hull sites and cited SCULL lean data, then emits literal cue indices from the authored stroke number; no rowing motion is computed here, and the compiler resolves the operations when compiled.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanAquatic.doubleScull` places the bow and stroke rowers on one hull stroke, giving each their own seat, stretchers and handle grips and sharing the selected stroke's catch, extraction and nextCatch cues; its tests `shares one placed stroke cue track while each rower keeps their own station` and `follows the authored stroke, hull stations and interval options` in `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.test.ts` verify those station and cue outcomes, contiguous trunk phases, shifted cue indices for another stroke, rewritten hull, performer and instant options, and deterministic replay.
