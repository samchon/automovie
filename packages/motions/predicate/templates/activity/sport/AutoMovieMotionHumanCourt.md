# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.stageCatch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The catch is `Throwing.catchObject` under the name the court vocabulary uses, so passes, rebounds and shots can cut to it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The partner's action, the ball, the meeting second, the give and the hands are the author's. Where along the flight the hands meet the ball is the compiler's intercept.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `catch-one-hand` and `catch-two-palms` ask for the release before the contact and the hold, the receiver's custody at `held`, open contact of each named hand at `secured` and `held`, and a passer whose hand is empty by then. Both refuse until pass and give are supplied as stage input.

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.rimHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns one live hand goal on a `ring` target about the hoop's `rimOpening` site. An author gives it to the arm stages of a layup or a hang on the rim.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hoop, radius, side and the number of hands are given. The place on the ring is one of three constant shares, the front for a lone hand and an eighth to either side for two, and the compiler turns the share into a point.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case hangs a hand on the rim. One has to ask for the palm on the ring while the rim moves, and for the two palms on their own sides.

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.chestPass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two staged arm reaches, a crouch, a look, the hands' digits and one prepared launch share the stroke's clock. A walking player passes with the same parts and without the crouch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The palm marks are the author's arm-length shares and the flight's seconds are given. The way the palms face is given too, or is `PASS_PALM`. The ball's own radius sets the width between them, and arms and launch speed are solved by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The catch cases and `throw-catch-paired` pass a ball with it and ask for the release before the reception and for a passer without the ball. The straightened arms and the spread palms after the release are not asked.

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.highHandContest

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both arms take two staged goals over the same planted crouch and look that the chest pass uses, through the private `stroke` form.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The marks of the elbows and palms are shares of the performer's own arm, mirrored by sign. The palms' attitude is an input with `CONTEST_PALM` for the usual one, and the compiler solves the shoulders and elbows.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `court-high-hand-contest` asks that `ready`, `stroke`, `strokeEnd` and `relax` come in order, that both palms are higher at the stroke than at the entry, and that they come back to where they began. It refuses until timing and marks are supplied.

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.dribble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One arm reach rides the ball over the entered base, a flat hand stays shaped, and one prepared launch per push aims at the rebound that the next push meets. The base is whatever the player entered with, so the dribble rides on a stance or a run.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Period, contact time, palm place and stroke are given, and the time away from the ball is a declared split of the period. The speed of each release and the bounce that returns the ball are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `court-dribble` checks two pushes and releases in order, the open palm on the ball at both pushes and at the hold, a ball lowered by the authored stroke, and planted soles.

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.travel` paces the attacker, a live look follows the attacker's sternum, and an optional arm reach contests a pass. The same parts guard any moving opponent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place to keep is declared as a gap and a bias in the line from the attacker to the protected point, with the reaction delay. The steps that keep it are planned by the compiler from the given gait.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `court-guard` asks that the hips of attacker and defender stand the requested gap apart at the end of a drive. It refuses until gait and steps are supplied, and it does not ask that the defender stands on the basket's line.

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.boxOut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A crouch, two arm goals and an optional look over an entered stance make the seal, through the private `stance` form that `ready` shares. A rebound or a jump may cut in from `ready`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Depth, pitch, hand goals and seconds are the author's. The balance over the planted soles and the bent legs are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `court-box-out` asks for lowered hips at `ready`, risen hips after `relax` and soles that do not slip between them. It refuses until the posture is supplied, and the contact with an opponent's body is not asked.

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.ready

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the shared stance without a rise when `relax` is zero, and it lets any action cut in at once. The look follows an opponent when one is named.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Depth, pitch, hand goals, opponent and seconds are declared. The template only drops the last phase when no recovery is asked.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `court-ready` asks that `ready` and `relax` come in order, that the hips are still low at the end of the film and that the soles stay. It refuses until posture and set time are supplied.

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.jumpShot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A takeoff, a ballistic arc and a landing carry two staged arm reaches, the hands' shapes and one launch of the held ball. The layup is the same private form with another takeoff foot.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The phases in the air are shares of the flight's own length, so no second of the flight is written. Course, depth, arm goals and aim are authored, and the compiler solves push, arc and release.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `court-jump-shot` asks for gather, takeoff, release and follow in order, both feet above the floor at the release and an empty hand at the follow. It refuses until the shot is supplied, and whether the ball passes the rim is not asked.

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.layup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The jump shot's parts leave from the selected foot, so an approach can run into it. Its family is `jump`, which lets other jumps follow the same cuts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Takeoff foot, launch course, arm goals and aim are given. Entry velocity and the arc are joined by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `court-layup` asks the same order, airborne release and empty hand as the jump shot, from quiet standing. The approach and the one-foot takeoff are not asked.

# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.rebound

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared jump carries either two arm reaches, or yields both arms so that a catch plays over it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The grab is a share of the flight, and the grab and secure goals are the author's. The arc and the landing are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `court-rebound` asks for gather, takeoff and grab in order, feet above the floor at the grab, and palms that come down afterwards. It refuses until the jump is supplied, and no ball is in it.
