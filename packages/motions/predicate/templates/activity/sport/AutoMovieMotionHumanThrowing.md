# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.pass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One prepared launch swings through a given frame over the entered base, and the hand opens at the release. It shares the private `delivery` form with every throw of this file.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Release frame, velocity, follow distance and both durations are given. The arm's way to the frame and the ball's flight after it are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`throw-pass` asks for the ball in the grip at the start, at the authored place at the release and gone at the end, and for the metres its stated velocity takes it ahead in a tenth of a second.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One prepared launch carries the arm's stages, its release and its aim over the base. Two turns of the trunk bring the shoulders back and round, and a stride makes a `Base.footwork` the base. An object loosed from a held launcher leaves the hand's shape alone.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The style places the hand by directions from the shoulders, shares of the performer's own arm and the way the palm faces, and turns the shoulders by angles. These are authored form for every body and either hand. The hand's joint follows from the performer's own palm, so the thing leaves with the palm behind it however it was taken. A stride counts leg lengths, or metres when the author states them. Aim, speed and flight are the author's and the compiler's.

The windmill passes four places, and the hand rests at each, because a reach cannot run through several places in one course. The place is tagged in `THROW_FORMS`. Repair: when the engine has that course, declare the circle as one.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`throw-object-windmill`, its left-handed twin and `throw-object-underarm` name a style alone. They ask for a hand that is ahead, overhead, behind and below the shoulder in that order, a palm behind the ball at the release, a ball that leaves at its elevation, a hand that goes on after it, and a foot that steps 0.7 to 0.8 of the leg or feet that stay. `throw-own-swing` lays out its own swing and asks for the ball at that place at the stated second. No case looses a stone from a sling, and today's compiler refuses the swing of such a launch.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwBall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the shared delivery aimed at a target with a given elevation, so an overarm throw, an underarm throw and a toss differ only in the style.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The style places the hand by directions from the shoulders, shares of the performer's own arm and the way the palm faces, and turns the shoulders by angles. These are authored form for every body and either hand. The hand's joint follows from the performer's own palm, so the thing leaves with the palm behind it however it was taken. Target and an optional tolerance are declared, the elevation is the author's or the style's, and the compiler solves the release speed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`throw-overarm` with either hand, `throw-underarm` and `throw-toss-left` throw to a receiver who takes the ball. They ask for the way of the hand that the style names, a palm behind the ball, a ball that meets the mark within a centimetre, both of the receiver's palms on it and planted soles.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.strideThrow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.footwork` of the opposite foot carries the shared delivery, and the foot lands as the arm is farthest behind.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The style places the hand by directions from the shoulders, shares of the performer's own arm and the way the palm faces, and turns the shoulders by angles. These are authored form for every body and either hand. The hand's joint follows from the performer's own palm, so the thing leaves with the palm behind it however it was taken. The stride counts leg lengths unless the author states metres. The direction of the release for the stated speed and point is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`throw-stride` steps by the form's own length and `throw-stride-left` by a stated half metre. They ask for the plant before the release, the length of the step, a foot that comes back, the way of the overarm hand and the stated speed of the ball.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.catchObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One intercept, by a hand or by paired palms, plays over the entered base, and the approach phase ends at the intercept's own `caught` event. Another throw may cut in from `secured`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Partner, ball, give and an optional meeting second are declared. The earliest reachable meeting, the arms and the time of the approach are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The styled throws and `throw-catch-paired` ask for release, contact, hold and custody in order, both palms on the ball's skin and the ball at the mark. `throw-catch-unplaced` expects a refusal for a pass that no performer throws. `throw-catch-one-hand` asks the same of one hand and keeps the other off the ball.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.fieldGrounder

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A planted stand, a crouch and an intercept by the hand or the worn glove meet at `ready`. The baseball template uses it for a ball that is really hit.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Knee, pitch, seconds, the hit and an optional meeting second are given. The place of the meeting along the rolling ball is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`throw-field-grounder` takes a low pass in the bare left hand. It asks for the ball in the grip at `ready` at the scheduled second, hips a tenth of a leg lower from `ready` to `relax` and planted soles. No case fields into a worn glove or after a bounce.

Unproven: the case is written, not run. Repair: add the glove and the bounce, and run them when the engine is finished.

- satisfied: false
