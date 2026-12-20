# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.chestPass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the planted two-hand chest pass with ready, stroke, follow-through and recovery phases and a launched target; the compiler solves the hands, body and ball flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The author supplies five durations, stance depth and pitch, three palm marks and flight time. Opposing palms face the midline. The compiler measures arm lengths, resolves the held ball radius and calculates release velocity.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.chestPass: Composes the planted two-hand chest pass with ready, stroke, follow-through and recovery phases and a launched target; the compiler solves the hands, body and ball flight. It promises a ball released from the chest toward the target that a receiver can meet. The feature case `catch-one-hand` in `packages/motions/src/executable/cases/feature/catchFeatures.ts` passes a ball at a chest-height target 2.2 m ahead with a 0.42 s flight to a partner 2.5 m away and requires the passer's `release` before the receiver's `contact` and `secured`, and the passer's right hand off the ball once it is secured.
