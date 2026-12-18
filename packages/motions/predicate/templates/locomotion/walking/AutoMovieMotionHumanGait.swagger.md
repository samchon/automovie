# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.swagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls walk with the caller params overlaid by the HUMAN_GAIT_SWAGGER carriage values, returning the prepared walk result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

swagger applies the fixed HUMAN_GAIT_SWAGGER data to the context and passes it to walk; it adds no computation and relies on declareWalk and performTravel for targets and compiled motion.
