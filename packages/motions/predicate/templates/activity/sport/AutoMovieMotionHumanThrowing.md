# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.pass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One prepared launch swings through a given frame over the entered base, and the hand opens at the release. It shares the private `delivery` form with every throw of this file.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Release frame, velocity, follow distance and both durations are given. The arm's way to the frame and the ball's flight after it are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `throw-pass` checks that the grip holds the ball at the start, that it is empty at the end and that the ball is at the authored place at the release. The outgoing velocity is not asked.

# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The author's swing and aim go into one prepared launch, and a stride adds a `Step.lunge` as the base. An object the hand keeps on release leaves the hand's shape alone.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Swing stages, phases, aim, recovery and the stride's length are given. The template only orders them and picks the opposite foot for the stride.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `throw-object-overarm` and `throw-object-windmill` ask for the ball in the grip at the start and out of it at the end, planted soles for the first and moved hips for the second. Both refuse until a swing is supplied, and where the ball lands is not asked.

# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwBall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the shared delivery aimed at a target with a given elevation, so an overarm throw, an underarm throw and a toss differ only in the author's swing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Target, elevation and an optional tolerance are declared, and the release speed that meets them is solved by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `throw-overarm`, `throw-underarm` and `throw-toss` ask for the grip on the ball at the start and an empty grip at the end. They refuse until swings are supplied, and the hit on the mark is not asked.

# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.strideThrow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A lunge of the opposite foot carries the shared delivery, with two phases that name the stride and the plant.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Stride length, its two durations and the release speed are given. The direction of the release for that speed and point is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `throw-stride` asks for the plant before the release, a left sole advanced by the 0.5 m stride within the film's site tolerance, and a ball that has left the grip at the end. It refuses until the swing is supplied.

# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.catchObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One intercept, by a hand or by paired palms, plays over the entered base, and the approach phase ends at the intercept's own `caught` event. Another throw may cut in from `secured`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Partner, ball, give and an optional meeting second are declared. The earliest reachable meeting, the arms and the time of the approach are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `throw-catch-paired` asks for release, contact, hold and custody in order with both hands on the ball, and refuses until a pass is supplied. The case `throw-catch-unplaced` expects a refusal for a pass that no performer throws.

# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.fieldGrounder

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A planted stand, a crouch and an intercept by the hand or the worn glove meet at `ready`. The baseball template uses it for a ball that is really hit.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Knee, pitch, seconds, the hit and an optional meeting second are given. The place of the meeting along the rolling ball is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case fields a moving ball. One has to ask for the ball in the glove at `ready`, both soles planted and the hips low until `relax`.
