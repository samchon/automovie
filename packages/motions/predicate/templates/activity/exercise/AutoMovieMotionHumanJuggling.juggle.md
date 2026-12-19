# src/templates/activity/exercise/AutoMovieMotionHumanJuggling.ts#AutoMovieMotionHumanJuggling.juggle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Juggles staged props through performLayered, declaring prepare and juggling phases with an AutoMovieMotionHumanCustody.juggle operation in the limbs layer and returning the prepared pattern.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

juggle only packs the authored pattern into the Custody.juggle primitive and literal phase lengths, renames the action end to relax and compiles with JUGGLING_CUTS through performLayered; the compiler computes throw sites, flight and catches without any calculation here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanJuggling.juggle declares: Juggles staged props through performLayered, declaring prepare and juggling phases with an AutoMovieMotionHumanCustody.juggle operation in the limbs layer and returning the prepared pattern. The public SDK feature cases in packages/motions/src/executable/cases/feature/jugglingFeatures.ts ("juggling-two-balls-31", "stand", "takeRight") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
