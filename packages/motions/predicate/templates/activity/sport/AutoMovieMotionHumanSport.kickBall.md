# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.kickBall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the authored backswing and follow-through with a short forward stroke, instep leg strike through the ball and ball deflection; the compiler solves the kick and ball contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playKickBall, which writes literal foot facing and through vectors, the cited 0.1 s stroke and foot-peak range, and a sendBall request from authored params, without computing foot motion.
