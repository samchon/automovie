# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.forehand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the tennis forehand with backswing, forward swing, contact follow-through and recovery, racket face strike, carry and live ball deflection; the compiler solves the racket and ball motion.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playForehand, which writes literal backswing impact minus SWING, stroke 0.065, cited racket peak range and ballBack facing targets from authored params, without computing the swing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.forehand` keeps its promise: Composes the tennis forehand with backswing, forward swing, contact follow-through and recovery, racket face strike, carry and live ball deflection; the compiler solves the racket and ball motion. The SDK test coverage in `packages/motions/src/executable/cases/feature/sportStrikeFeatures.ts` (sport-forehand) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
