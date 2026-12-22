# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.clubSwing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.cut` with a club's `strike` site in place of an edge, thrown from the weapon side.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The sideways direction in the target's frame follows the hand by sign, as the name means. Windup, swing, speeds and seconds are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-club-swing` checks the strike site on the target at `stroke` with the club held. The sideways path is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.clubStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the same cut brought down from above.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Line and direction are fixed by the name, and everything else is given.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-club-strike` checks the strike site on the target at `stroke` with the club held. The fall from overhead is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeSlash

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.cut` across the body from the weapon side, and `knifeBackslash` returns it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The direction follows the hand by sign, and windup, swing, speeds and seconds pass through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-knifeSlash` checks the three instants of the stroke in order and a knife held at `stroke`. The blade on the target is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeBackslash

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the slash back from the opposite side.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Line and direction are the mirror of `knifeSlash`, and the author gives the rest.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-knifeBackslash` checks the three instants of the stroke in order and a knife held at `stroke`. The blade on the target is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.knifeStab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.thrust` straight into the target.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only the forward direction in the target's frame is fixed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-knife-stab` checks the point on the target at `stroke` with the knife held.

# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.stabOverhand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is a cut from above that leads with the point, for a knife taken by its reverse grip.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Handle, line and direction are fixed by the name. The template does not turn the knife in the hand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-knife-stab-overhand` picks the knife up by `reverseGrip` and checks the point on the target at `stroke` with the knife held.
