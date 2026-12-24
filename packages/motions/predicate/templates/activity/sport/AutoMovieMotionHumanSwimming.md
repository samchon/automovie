# src/templates/activity/sport/AutoMovieMotionHumanSwimming.ts#AutoMovieMotionHumanSwimming.immersed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Water.immersed` operation fills one phase, so a float, a glide or an underwater stroke can follow a dive and lead into a swim.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The water, the way of moving and the duration pass through as they are given. Drag, buoyancy and the limb path are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `swim-immersed-float` and `swim-immersed-breaststroke` check an immersed end. The distance of a glide and the kick of the stroke are not asked.

# src/templates/activity/sport/AutoMovieMotionHumanSwimming.ts#AutoMovieMotionHumanSwimming.butterfly

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the butterfly of `Aquatic.swim` for an author who only knows the water's height and how many strokes to swim.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both members pass straight through. The stroke's cadence belongs to the compiler's swim law.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `swim-butterfly` checks an immersed end after two cycles. Both arms leaving the water together is not asked.
