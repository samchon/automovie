# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.goalkeeperDive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the push-off, sagittal turning flight and side slide arrival on the ground; the compiler solves the dive launch, airborne turn and contact stop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playGroundDefense, which writes a literal quarter somersault sign from the authored side and a slide arrival request using side, feet and friction, without computing the dive.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.goalkeeperDive: Composes the push-off, sagittal turning flight and side slide arrival on the ground; the compiler solves the dive launch, airborne turn and contact stop. It promises a dive that leaves the ground toward the chosen side and lands low. The feature cases `sport-keeper-dive-left` and `sport-keeper-dive-right` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` push off both feet at 2 m/s sideways and 1.5 m/s up and require `flight` before `touchdown`, and the hips at least 0.3 m lower and at least 0.3 m along the floor from the film start at `touchdown`.
