# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.doubleScull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares a two-rower double scull through aquaticDoubleScull, returning the bow and stroke rider operations from AutoMovieMotionHumanAquaticCrew.prepareScull together with shared catch, extraction and nextCatch cue records.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

aquaticDoubleScull builds the crew by calling AquaticCrew.prepareScull, whose aquaticCrewRower helper only writes ride, trunkLean and gripOn declarations from hull sites and cited SCULL lean data, then emits literal cue indices from the authored stroke number; no rowing motion is computed here, and the compiler resolves the operations when compiled.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanAquatic.doubleScull declares: Declares a two-rower double scull through aquaticDoubleScull, returning the bow and stroke rider operations from AutoMovieMotionHumanAquaticCrew.prepareScull together with shared catch, extraction and nextCatch cue records. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
