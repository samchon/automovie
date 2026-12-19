# src/templates/activity/exercise/AutoMovieMotionHumanDrill.ts#AutoMovieMotionHumanDrill.drill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Performs a bodyweight drill through repeatStance using the authored row from DRILL_ROWS with options and mirrored side, composing repeated postures over planted feet and returning the prepared drill.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

drill selects the cited DRILL_ROWS table entry and passes authored options with the mirrored flag to repeatStance, which builds phase and key declarations with Phases.repeat, Base.support, optional Custody.prepareCarry and performLayered; no joint pose or timing is computed here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanDrill.drill declares: Performs a bodyweight drill through repeatStance using the authored row from DRILL_ROWS with options and mirrored side, composing repeated postures over planted feet and returning the prepared drill. The public SDK feature cases in packages/motions/src/executable/cases/feature/drillFeatures.ts ("drill") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
