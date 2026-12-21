# src/templates/performance/percussion/AutoMovieMotionHumanPercussion.ts#AutoMovieMotionHumanPercussion.cymbalStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Template `AutoMovieMotionHumanPercussion.cymbalStrike` delegates to `strike("cymbalStrike", stick, cymbal, "edge")`, composing `AutoMovieMotionHumanBase.entered` (requiring `stick` held in `hand`) with `AutoMovieMotionHumanInstrumentStroke.stickStroke` aimed at the cymbal's `"edge"` site and decisive at `contact1`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function forwards authored stick stroke parameters and `{ type: "site", entity: cymbal, site: "edge" }` into `Stroke.stickStroke`, computing no raise height, impact timing, rebound velocity or arm pose locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK feature cases in `packages/motions/src/executable/cases/feature/percussionFeatures.ts` (`"percussion-cymbal"`, `"strike"`) compile `AutoMovieMotionHumanPercussion.cymbalStrike` and judge the compiled cymbal-edge strike together with the shared joint-range, clearance, continuity and balance verdicts.
