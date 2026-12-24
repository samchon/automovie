# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.stageCatch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The catch is `Throwing.catchObject` under the name the court vocabulary uses, so passes, rebounds and shots can cut to it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The partner's action, the ball, the meeting second, the give and the hands are the author's. Where along the flight the hands meet the ball is the compiler's intercept.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`catch-one-hand` and `catch-two-palms` receive a chest pass that is called by its name alone. They ask for the release before the contact and the hold, the receiver's custody at `held`, open contact of each named hand at `secured` and `held`, and a passer whose hand is empty by then.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.rimHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns one live hand goal on a `ring` target about the hoop's `rimOpening` site. An author gives it to any arm stage, such as that of a box-out, a rebound or a hang.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hoop, radius, side and the number of hands are given. The place on the ring is the author's, or that of `RIM_PLACES`: the front for a lone hand and an eighth to either side for two. The compiler turns the share into a point.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`court-rim-hand` lays the right palm on the front of a low rim and the left palm an eighth of the ring to its own side, `court-rim-pair` both an eighth to their sides and `court-rim-own` both near the ends of the ring's width. They ask for both palms within two centimetres of those points while the player holds. A rim that moves is not asked. Repair: add a rim that swings under two hands.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.chestPass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two staged arm reaches, a crouch, a look, the hands' digits and one prepared launch share the stroke's clock. A walking player passes with the same parts and without the crouch.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Ball, target and seconds of flight are the author's. The palms' places are shares of the performer's own arm from the middle of the shoulders, authored form unless the author gives others. The ball's own radius sets the width between the palms, and the compiler solves arms and launch speed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`court-chest-pass` names no form. It asks for both palms on the ball's skin at `ready` and `release`, arms bent at the one and at least four fifths long at the other, a ball that meets the mark within three centimetres after its stated flight, empty hands and planted soles. The catch cases and `throw-catch-paired` receive the same pass. The pass on the move and the author's own marks are not asked. Repair: add a walking passer and one with own marks.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.highHandContest

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both arms take two staged goals over the same planted crouch and look that the chest pass uses, through the private `stroke` form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The marks of the elbows and palms are shares of the performer's own arm, mirrored by sign, and authored form unless the author gives others. The compiler solves the shoulders and elbows.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`court-high-hand-contest` names only the place of the shot. It asks that `ready`, `stroke`, `strokeEnd` and `relax` come in order, that both palms stay a fifth of the arm above the crown and face the shooter from the stroke to `relax`, that they come back to where they began and that the soles stay.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.dribble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One arm reach rides the ball over the entered base, a flat hand stays shaped, and one prepared launch per push aims at the rebound that the next push meets. The base is whatever the player entered with, so the dribble rides on a stance or a run.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Period and contact time are the author's or the form's, and the time away from the ball is a declared split of the period. Palm and stroke are shares of the shoulders, the hips' height and the thigh, or metres when the author states them. The speed of each release and the bounce that returns the ball are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`court-dribble` and `court-dribble-left` name the ball, the hand and two bounces. They ask for the pushes and releases in order and a period apart, the open palm on the ball at each push and at the hold, a ball ridden down by a fifth of the hips' height, a turn upward between two pushes, a ball beside the hand's own hip that never sinks into the floor, and planted soles. The dribble on the run and the author's own palm are not asked. Repair: add a runner who dribbles at an own height.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` paces the attacker, a live look follows the attacker's sternum, and an optional arm reach contests a pass. The same parts guard any moving opponent.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place to keep is declared as a gap and a bias in the line from the attacker to the protected point, with the reaction delay. Without a gap it is the length of the defender's own arm and hand. The compiler plans the steps from the gait.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`court-guard` keeps up with an attacker who drives to one side. It asks that the hips stand the requested gap apart at the end, that the defender is within 14 degrees of the line from the attacker to the basket, and that the chest is turned to the attacker. The gap of the defender's own arm and the raised hand are not asked. Repair: add a guard without a gap and one with a hand.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.boxOut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A crouch, two arm goals and an optional look over an entered stance make the seal, through the private `stance` form that `ready` shares. A rebound or a jump may cut in from `ready`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Depth is a share of the stature, the hands' places are directions and shares of the performer's own arm, and the seconds are the form's, each replaced by the author's own. The balance over the planted soles and the bent legs are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`court-box-out` states only how long the player holds. It asks for hips lowered by a tenth of the stature from `ready` to `relax` and back at their height at the end, palms farther apart than the shoulders are wide, and soles that do not slip. The contact with an opponent's body is not asked. Repair: add an opponent behind the arms.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.ready

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the shared stance without a rise when `relax` is zero, and it lets any action cut in at once. The look follows an opponent when one is named.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The posture is the form's shares of the performer's body and each part gives way to the author's own. The template only drops the last phase when no recovery is asked.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`court-ready` asks that `ready` and `relax` come in order, that the hips are still low at the end of the film, that both palms wait ahead of the breastbone and that the soles stay. The look at an opponent is not asked. Repair: add an opponent who walks past.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.jumpShot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A takeoff, a ballistic arc and a landing carry two staged arm reaches, the hands' shapes and one launch of the held ball. The layup is the same private form with another takeoff foot.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The phases in the air are shares of the flight's own length, so no second of the flight is written. The spring rises by a share of the leg, the shooting hand is placed by directions and shares of the performer's own arm, and the guiding palm lies on the ball by the ball's radius. Each part gives way to the author's own. The compiler solves push, arc and release.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`court-jump-shot` and `court-jump-shot-left` name the ball and the rim alone. They ask for gather, takeoff, release and follow in order, soles a fifth of the leg off the floor at the release, a palm above the crown and behind the ball that turns over after it, the other palm on the ball's side until it leaves, an empty hand at the follow, and a ball that meets the rim's centre within three centimetres after its stated flight.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.layup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The jump shot's parts leave from the selected foot, so an approach can run into it. Its family is `jump`, which lets other jumps follow the same cuts.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Takeoff foot and aim are the author's. The rest is the layup's own row of the same shares of leg and arm as the jump shot, and the compiler joins the entry velocity to the arc.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`court-layup` and `court-layup-left` ask the same order, airborne release, high palm, guided ball, empty hand and meeting with the rim as the jump shot, from quiet standing. The approach and the one-foot takeoff are not asked. Repair: add a layup from a run that asks which sole leaves the floor last.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.rebound

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared jump carries either two arm reaches, or yields both arms so that a catch plays over it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The grab is a share of the flight, and the hands close by directions and shares of the performer's own arm with room for a ball a little wider than the head, or at the author's own goals. The arc and the landing are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`court-rebound` names only where the ball is. It asks for gather, takeoff and grab in order, soles a fifth of the leg off the floor at the grab, palms two fifths of the arm above the crown that face each other with room for a ball, and the same palms under the chin at the end. No ball is in it, and the arms given up to a catch are not asked. Repair: add a missed shot that a second player catches in the air.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
