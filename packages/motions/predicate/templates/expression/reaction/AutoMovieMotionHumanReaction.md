# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.knockdown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.lieDown` through the seat onto the back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three lengths are parameters. The way to the seat is free of balance, which the template states with its reason: a knocked-down body falls.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `reaction-knockdown` asks for the seat on the floor at the stated second, for the hips, the thighs, the shanks and the feet on the floor then, with both heels ahead of the hips, and at the end for the hips, the chest and the head on it, the head behind the hips and the chest facing up. The test beside the file does the same for a small, an average and a tall body.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.balanceRecovery

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.capture` of the stated impulse. The compiler finds the steps.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The impulse and both lengths are parameters. An impulse that no step can catch is reported with the largest that can be, and only the wait before it is played, as the description says: `onBaseFailure` names no other movement in its place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `reaction-balance-recovery` asks for hips that keep still before the impulse, go back after it and end between the heels and the toes with both feet down. The test beside the file asks for a step where the impulse is larger, for the largest impulse in the refusal of one that cannot be caught and for a refusal of a recovery that ends before the step.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.slipOnIce

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A slide of one heel as the base and a backward lean of the trunk over it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the travel, the lean and both lengths are parameters. The lean goes backward from the heading and into the spine, which is stated in the template.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-slip-on-ice-left` and `-right` ask for a foot that slides the stated distance ahead, for the other one where it was, for a chest that looks up by the stated lean as the foot stops and is upright at the end, and for the order of the instants.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.perturb

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Force.respond` to the load, or `Force.pivot` for a throw. The answer gives the action its length.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The outcome, the partner and the fulcrum are parameters. Without an outcome the compiler finds the answer from the load.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `reaction-perturbed` strikes the breastbone with an impulse and asks for a neck that goes with it, for both feet down at the end and for the hips between the heels and the toes. The case `reaction-thrown` asks for a body that leaves the floor over a partner's hip and lands on its back beyond a partner who still stands. The test beside the file asks for a refusal of an impulse that moves nothing and of an outcome that does not fit it.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.stagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Force.respond` with a step, whose own events split the clock.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The speed, the source of the push and the manner are parameters. The compiler times the tipping and the catch.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-stagger-ahead` and `-side` ask for hips that have left before the first foot does, for hips and a neck farther from the push at the end, and for both feet down under a standing body. The test beside the file asks for a landing after the tipping and for the largest speed in the refusal of one that cannot be caught, which is then caught.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.shoved

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `stagger` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `stagger` pass through.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-shoved-ahead` and `-side` ask the same of a shove as the cases of `stagger` ask of a push.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.duck

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `Everyday.crouch` under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `crouch` pass through.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `reaction-duck` asks for hips lower by the stated depth, for a head that comes down at least as far, for a chest that looks down by the stated pitch and for both palms bearing while the body is low, and for a body that stands as before at the end. The tests beside the file ask for the palms on the thighs and for a refusal where a shallow crouch leaves them out of reach.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.diveForCover

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The descent of `Floor.lieDown` onto the front, under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of the descent pass through. The front is what the name says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `reaction-dive-for-cover` asks for knees, hands and trunk that land in this order, for a chest off the floor while the hands take the weight, and for the hips and the chest on the floor at the end with the chest facing it.

Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.dodge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Step.shuffle` with a following foot.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the travel, both lengths and the turn are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `evade-dodge` and `evade-dodge-left`, each with and without a turn, and `evade-startle-to-dodge` ask for hips that go the stated way to the stated side and for a standing end, and the first four for a chest that ends at the stated turn. `evade-dodge-guarded-left` and `-right` step out of a guard and ask for both palms before the chin all the way. The test beside the file asks, for each side, for the near foot across first and the other after it.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.flinch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A lean of the trunk away from the threat, a bend of the neck and a fist of each free hand at its goal, all peaking together.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The threat, the lean, the shift, the neck, both goals, the intensity and both lengths are parameters. Without a threat the body leans back from its heading. Any action may cut in at any instant, and none is named.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-flinch-ahead`, `-side`, `-slight-ahead` and `-slight-side` ask at the peak for hips that went the stated way from the threat, times the intensity, for a neck past them by the lean, for the bend of the neck and for each fist on the cheek of its side. They ask for both feet on the floor throughout and for the hips, the neck and the hands back at the end. The capture cases of `reactionCases.ts` ask for the fists before the face. The test beside the file asks for a weapon that stays in its hand while the free one covers.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.startle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `flinch` at full intensity, under its own name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `flinch` pass through. The full intensity is what the description says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-startle-ahead` and `-side` ask of the full intensity what the cases of `flinch` ask: the way from the threat, the lean, the neck, both fists on the cheeks and the return.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.give

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A lean of the trunk or a turn of the head, away from a target or toward it, over the entered base. A recoil adds the authored steps.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The part, the way, the degrees, the shift, the recoil and the lengths are parameters. A head needs a target, which decides the side it turns to. A trunk without one leans along its heading, as the parameter says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-give-head-toward-left`, `-toward-right`, `-away-left` and `-away-right` ask for a head that faces the stated degrees to or from the target at the peak and straight ahead before and after. The cases `reaction-give-trunk-ahead` and `-back` ask for hips that went the stated way, for a neck past them by the lean, for a chest tipped by it and for the return.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.slapped

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `give` with the head, away.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `give` pass through. The part and the way are what the name says, and the hand that strikes decides the side.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-slapped-left` and `-right` ask for a head that faces the stated degrees to the other side at the peak and straight ahead at the end. The test beside the file does so too. Two cases of `stageFightFeatures.ts` play it as the answer to a slap and to a backhand.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.grabbed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `give` with the trunk, toward the hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `give` pass through. The part and the way are what the name says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `reaction-grabbed-ahead` and `-side` ask for hips that went the stated way to the hand, for a neck past them by the lean, for a trunk that stays there from the peak until it lets go and for the return.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.leanBack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `give` with the trunk, away.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The parameters of `give` pass through. The part and the way are what the name says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `evade-lean-back` asks for hips that go the stated way from the threat and a head that goes farther. The test beside the file asks for a recoil that starts at the stated 720 degrees a second and for the step that catches it. Cases of `stageFightFeatures.ts` and `strikeFeatures.ts` play it as the answer of the struck partner.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.wetFloorSlipAndRecover

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A catch is footwork with one slide and one step under two leans, a fall is a support whose feet glide and whose seat and hands land, and in both each hand traces a circle beside its shoulder.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

How far the foot goes, the turns of the arms and every second are the caller's. The speed of an arm follows from its turns and the time. A shape of the fall states the tilt, the bend of a knee, the neck and the way the arms go back. The soles, the seat and the palms on the floor give the hips, the ankles, the elbows and the wrists of any body. `WET_SLIPS` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Eight cases slip with either foot into either outcome, from a stance and at the end of a walk. They ask for the way of the foot, for one turn of each hand round its shoulder, for the shocked mouth and for the tilt of the chest at each instant. A catch ends on two feet that stand wide with the knees bent. A fall has the seat, both palms and both feet on the floor from the strike to the end, and the case `hazard-slip-fall-forearms` has both forearms there instead. Two tests beside the file ask for the contacts of a hand and of a forearm.

Broken: the compiler refuses `travel` of a support contact and `balance` of a support key, which `fallen` declares, so no fall plays. Repair: play both in the compiler's support, then run the cases and the tests.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.startledJumpBack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The feet hop back by a support with a flight or step back by footwork, the free hands go to places before the chest, and the shoulders, the face, the gaze and the breath are added over them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place of each foot is a stated distance behind its own sole along the line from the stimulus. The height of the hop is left to the compiler, which has it from the seconds in the air. The shapes state the tilt and the bend of the knees. The hips and the ankles follow from soles that lie on the floor. `JUMP_BACK` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `hazard-startled-hop`, `-hop-from`, `-step-left` and `-step-right` ask for both soles the stated way straight back or straight from a point ahead and to the left, for feet off the floor in the middle of the hop and for its seconds, for the bend of the knees before and after it, and for a step that brings the leading foot down while the other stands. They ask for palms before the chest, for wide eyes, for the eyes and the head on what startled and for hips turned to it.

Broken: the compiler refuses `balance` of a support key, which `hopped` declares, so no hop plays. Repair: play it in the compiler's support, then run the cases.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.confusedLookAround

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is an idle on both feet whose habits look at places left, right and behind, two of them with a tilt of the head, and which may end with the palms turned up.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The looks are targets, so how the eyes, the head and, for the look behind, the trunk share a turn is the compiler's. The waits between them are drawn by the compiler from the stated ranges. `CONFUSED` holds authored values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `hazard-confused-plain` and `-asking` ask for the order of the looks, for both eyes on each place while its look is held, for the nose to its side, for eyes that are there halfway into the first look while the head is not, for shoulders that turn with the look behind, for the raised brow, for feet that stay and for palms apart at the end where they are asked for.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.aroundAt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a place about the hips at the height of the chest for a look, and holds no movement of its own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

An azimuth and two metres are stated on a level frame. No position of the performer enters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks for the azimuth of the look behind. The cases of the confused look ask for both eyes on three of these places, two metres from the performer at the height of the chest.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
