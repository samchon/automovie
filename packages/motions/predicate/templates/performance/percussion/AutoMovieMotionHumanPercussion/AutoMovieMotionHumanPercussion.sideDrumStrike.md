# src/templates/performance/percussion/AutoMovieMotionHumanPercussion.ts#AutoMovieMotionHumanPercussion.sideDrumStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Template `AutoMovieMotionHumanPercussion.sideDrumStrike` delegates to `strike("sideDrumStrike", stick, drum, "head")`, composing `AutoMovieMotionHumanBase.entered` (requiring `stick` held in `hand`) with `AutoMovieMotionHumanInstrumentStroke.stickStroke` aimed at the drum's `"head"` site and decisive at `contact1`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function forwards authored stick stroke parameters and `{ type: "site", entity: drum, site: "head" }` into `Stroke.stickStroke`, leaving transport timing, batter-head contact alignment and arm kinematics to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK feature cases in `packages/motions/src/executable/cases/feature/percussionFeatures.ts` (`"percussion-side-drum"`, `"strike"`) compile `AutoMovieMotionHumanPercussion.sideDrumStrike` and judge the compiled batter-head strike together with the shared joint-range, clearance, continuity and balance verdicts.
