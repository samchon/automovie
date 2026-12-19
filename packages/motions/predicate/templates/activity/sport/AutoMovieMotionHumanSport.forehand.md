# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.forehand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the tennis forehand with backswing, forward swing, contact follow-through and recovery, racket face strike, carry and live ball deflection; the compiler solves the racket and ball motion.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playForehand, which writes literal backswing impact minus SWING, stroke 0.065, cited racket peak range and ballBack facing targets from authored params, without computing the swing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.forehand: Composes the tennis forehand with backswing, forward swing, contact follow-through and recovery, racket face strike, carry and live ball deflection; the compiler solves the racket and ball motion. It promises a racket face that meets the ball at the stroke, strings facing the return and head out on the racket side, and launches it at the authored speed. The capture case `ball-forehand` in `packages/motions/src/executable/cases/ballStrikeCases.ts` takes a tennis racket up from the bench and returns a still ball 0.55 s in toward the return point at 8.9 m/s, and requires the face's centre within 15 mm of the ball's surface at `stroke`, the strings' normal along the return line, the head-to-handle axis across the line toward the body, the ball's centre travelling 8.9 m/s times 0.1 s along the line in the 0.1 s after the contact within 10 mm, the support foot slipping at most 5 mm and no range-of-motion overshoot.
