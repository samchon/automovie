# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.drawFromCarrier

## @evidence .agents/skills/contracts/templates.mdThe drawing hand carries the held prop toward the aperture. Slider-driven custody during extraction remains unresolved.

## @evidence .agents/skills/contracts/templates.mdAutoMovieMotionHumanHandling.drawFromCarrier binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.mdThe drawing hand carries the held prop toward the aperture. Slider-driven custody during extraction remains unresolved. The public SDK test `packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.remaining.test.ts` ("handling drawFromCarrier refuses an unstaged carrier draw") calls the template on the shared fixture, which stages no prop, with params cast past their type: a `sword` drawn by the right hand from a `scabbard`'s `seat` through its `mouth`. It checks only that the result is a failure with a non-empty finding path, not which parameter is refused. No feature case draws from a carrier, so a successful draw is unmeasured.
