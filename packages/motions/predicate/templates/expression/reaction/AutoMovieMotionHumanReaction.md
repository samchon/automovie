# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.knockdown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.lieDown` through the seat onto the back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three lengths are parameters. The way to the seat is free of balance, which the template states with its reason: a knocked-down body falls.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `reaction-knockdown` asks for the hips, the thighs, the shanks and the feet on the floor at `seated` and for the hips, the chest and the head on it at the end. The direction and the speed of the fall are not asked.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.balanceRecovery

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.capture` of the stated impulse. The compiler finds the steps, and the act is omitted when none can catch it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The impulse and both lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `reaction-balance-recovery` asks for the disturbance inside the film and for a standing end. The test beside the file asks for a refusal of an impulse that cannot be caught. The body's motion under the impulse is not asked.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.slipOnIce

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A slide of one heel as the base and a backward lean of the trunk over it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the travel, the lean and both lengths are parameters. The lean goes backward from the heading and into the spine, which is stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-slip-on-ice-left` and `-right` ask for a foot that slides the stated distance, for the order of the instants and for a standing end. The test beside the file asks for the other foot planted.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.perturb

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Force.respond` to the load, or `Force.pivot` for a throw. The answer gives the action its length.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The outcome, the partner and the fulcrum are parameters. Without an outcome the compiler finds the answer from the load.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for an answer to a real impulse and for a refusal of an outcome that does not fit it. A case has to ask for feet under the body after the answer.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.stagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Force.respond` with a step, whose own events split the clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The speed, the source of the push and the manner are parameters. The compiler times the tipping and the catch.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-stagger-ahead` and `-side` ask only for `caught` inside the film. The capture case of `reactionCases.ts` asks for hips carried away from the push. A case has to ask for the direction of the step.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.shoved

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `stagger` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `stagger` pass through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-shoved-ahead` and `-side` ask for `tipped` before `caught`.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.duck

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Everyday.crouch` under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `crouch` pass through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `reaction-duck` asks for the order of the instants, for hips that sink and for a standing end. The test beside the file asks for both palms braced at the low point. How far the head drops is not asked.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.diveForCover

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The descent of `Floor.lieDown` onto the front, under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of the descent pass through. The front is what the name says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `reaction-dive-for-cover` asks for a lying end. That the hands take the weight first is not asked.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.dodge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.shuffle` to the right with a following foot.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The travel, both lengths and the turn are parameters. The direction to the right is stated in the template and in its description.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The test beside the file asks for both feet across after the lead has landed, and a capture case shows it. A case has to ask for the distance of the hips and for a guard that stays.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.flinch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A lean of the trunk away from the threat, a bend of the neck and a fist of each free hand at its goal, all peaking together.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The threat, the lean, the shift, the neck, both goals, the intensity and both lengths are parameters. Without a threat the body leans back from its heading.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-flinch-ahead` and `-side` ask only for the peak inside the film. The capture case of `reactionCases.ts` asks for a head farther from the threat and for both wrists before the face at the peak.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.startle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `flinch` at full intensity, under its own name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `flinch` pass through. The full intensity is what the description says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-startle-ahead` and `-side` ask for the peak before the relaxation. The test beside the file asks for a weapon that stays in its hand while the free one covers.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.give

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A lean of the trunk or a turn of the head, away from a target or toward it, over the entered base. A recoil adds the authored steps.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The part, the way, the degrees, the shift, the recoil and the lengths are parameters. Without a target the trunk uses its heading and the head turns to the left, both stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays this name. The cases of `slapped`, `grabbed` and `leanBack` play it, and the test beside the file asks for a chest that follows a grab and gives way to a push.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.slapped

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `give` with the head, away.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `give` pass through. The part and the way are what the name says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Two cases of `stageFightFeatures.ts` play it as the answer to a slap and a backhand. The test beside the file asks for a slap from the left that turns the face to the right and lets it return.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.grabbed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `give` with the trunk, toward the hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `give` pass through. The part and the way are what the name says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-grabbed-ahead` and `-side` ask for the order of the instants. The way of the trunk is asked by the test beside the file.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.leanBack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `give` with the trunk, away.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `give` pass through. The part and the way are what the name says.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Cases of `stageFightFeatures.ts` and `strikeFeatures.ts` play it as the answer of the struck partner. The test beside the file asks for a recoil that brakes from its speed and steps.
