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

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.wetFloorSlipAndRecover

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A catch is footwork with one slide and one step under two leans, a fall is a support whose feet glide and whose seat and hands land, and in both each hand traces a circle beside its shoulder.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

How far the foot goes, the turns of the arms and every second are the caller's. The speed of an arm follows from its turns and the time, and neither the drop of the hips in a fall nor the forces of the strike are worked out here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Four cases slip with either foot into either outcome, and two tests beside the file ask for the contacts of a hand and of a forearm. None of the cases has been played, and none starts from a walk.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.startledJumpBack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The feet hop back by a support with a flight or step back by footwork, the free hands go to places before the chest, and the shoulders, the face, the gaze and the breath are added over them.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place of each foot is a stated distance behind its own sole along the line from the stimulus. The height of the hop is left to the compiler, which has it from the seconds in the air.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

One case hops without a stimulus and one steps back from a point ahead and to the left. Neither has been played. No case has a stimulus behind the performer, which the hop would turn round to.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.confusedLookAround

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is an idle on both feet whose habits look at places left, right and behind, each with a tilt of the head or a turn of the trunk, and which may end with the palms turned up.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The looks are targets, so how the eyes and the head share a turn is the compiler's. The waits between them are drawn by the compiler from the stated ranges.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A case with and one without the hands ask for the order of the looks, the side of the nose and the raised brow. Neither has been played, and the lead of the eyes over the head has no promise.

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.aroundAt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a place about the hips at the height of the chest for a look, and holds no movement of its own.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

An azimuth and two metres are stated on a level frame. No position of the performer enters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks for the azimuth of the look behind, and the cases of the confused look use three of these places.
