# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.clubSwing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.cut` from the weapon side with the club's `strike` site as point and edge.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line and the working sites are what the name means. The way through the target, the windup and the swing are the line's own form, and the seconds and the speed are the shared authored ones unless given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `blade-clubSwing` asks for the order of the stroke and for a striking end that comes across from the right onto the target with the club held.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.clubStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.cut` from above with the club's `strike` site as point and edge.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line and the working sites are what the name means. The way through the target, the windup and the swing are the line's own form, and the seconds and the speed are the shared authored ones unless given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `blade-clubStrike` asks for the order of the stroke and for a striking end that comes down onto the target with the club held.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeSlash

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.cut` from the weapon side.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line and the working sites are what the name means. The way through the target, the windup and the swing are the line's own form, and the seconds and the speed are the shared authored ones unless given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `blade-knifeSlash` asks for the order of the stroke and for an edge that comes across from the right onto the target with the knife held.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeBackslash

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.cut` from the other side, which returns a slash.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line and the working sites are what the name means. The way through the target, the windup and the swing are the line's own form, and the seconds and the speed are the shared authored ones unless given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `blade-knifeBackslash` asks for the order of the stroke and for an edge that comes across from the left onto the target with the knife held.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeStab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.thrust` with a short blade.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every member of the thrust passes through unchanged, and its way is straight ahead unless given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `blade-knifeStab` asks for the order of the stroke and for a point that goes ahead onto the target with the knife held.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.stabOverhand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.cut` from above with the point as the edge, held by the knife's `reverseGrip`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line and the working sites are what the name means. The way through the target, the windup and the swing are the line's own form, and the seconds and the speed are the shared authored ones unless given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `blade-stabOverhand` asks for the order of the stroke and for a point that comes down onto the target with the knife held in reverse.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
