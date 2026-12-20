# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.run

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use the supplied running pace or request the run gait. Bind one travel operation as the base and as the source of phase duration.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Kinematics resolves the route, footfalls, heading and elapsed time. The declaration only names the operation and the interruption windows.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use the supplied running pace or request the run gait. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry"); packages/motions/src/executable/cases/feature/sportFieldFeatures.ts ("sport-high-jump", "run", "fosburyFlop") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
