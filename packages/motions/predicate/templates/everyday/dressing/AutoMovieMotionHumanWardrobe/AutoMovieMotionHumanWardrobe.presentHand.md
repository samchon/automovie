# src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.presentHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared palm-down hand presentation from src/internal/apparel/presentHand.ts#presentHand for the performer, hand and hold, composing reach, hold and return declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanWardrobe.presentHand delegates to preparePresentHand, whose phases and reach goals are emitted as declarations from parameters and cited data; the Motion compiler solves the pose.
