# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.stageBladeFootwork

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.footwork` with a leading and a following foot carries the author's trunk lean. A chosen instant is also named `propCue`, so a blade can move on a footfall.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both foot marks, the lift, four durations and the lean are given. The template only names the other foot, and the weight between the soles is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-stage-blade-footwork` checks both lifts and settles in order and that each sole travels the authored 0.3 m within the film's site tolerance. The trunk lean is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.enGarde

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.guard` in the middle line under the name fencers use, and a lunge or a parry follows from it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template fixes only the guard's name. Goal, raise and hold pass through as they are given.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-strike-en-garde` checks that the hand still grips the sword at the end and that the fencer stands. The blade's line toward an opponent is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.cut` from above, the vertical cut a scene asks for most.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line and the downward direction in the target's frame are what the name means. Windup, speed, seconds and follow are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-strike-cut` checks the order of the stroke, the edge on the target at `stroke`, an edge lower there than at `strokeStart` and a sword still held.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.lunge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared `Fencing.thrust` takes a `Step.lunge` as its footwork, so foot and point land on the same instant and the fencer comes back to the stance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Lead foot, travel and the whole attack are given. How far the body carries the arm is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-strike-lunge` puts the target 1.8 m ahead, past a standing arm and blade, and checks the point on it at `stroke` with the sword held. The return to the stance is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.riposte

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.thrust` under the name of the answer to a parry, over whatever hold the parry left.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every member of the thrust passes through unchanged.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-strike-riposte` checks the point on its target at `stroke` and a held sword. It starts from a stand, so the continuation of a parry is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.parry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A held tool's working line and one arm reach of that tool bring the blade to a line, over an entered stance that must already hold it. The line is either a frame or a share of a partner's blade.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Axis, share along the blade, line, approach and hold are declared. The meeting of two moving blades is a live target that the compiler follows.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-strike-parry` checks the stroke's start before the stroke and a held sword at a fixed line. In `weapon-strike-taken` the partner parries a real thrust. Whether the two blades touch is not asked in either.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.bind

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the parry held on, renamed so that a scene can cut from one to the other.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It passes the parry's members through and adds nothing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-strike-bind` checks the stroke's start before the stroke and a held sword, against a fixed line. Pressure between two blades is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.taken

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parry's private `meet` form follows the blade that stopped the attack, and the phase lasts until a named action of the partner ends.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both shares, the stopping action and the freeing action are given. The seconds of the bind are read from the partner's clock by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-strike-taken` checks thrust, parry and release in order with the sword held. The case `weapon-strike-taken-unplaced` expects a refusal when no such parry is placed.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `Guard.take` set the feet and the torso, and `Guard.hold` brings both gloves up. Every strike of a bout starts from it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Foot marks, glove marks, depth, tuck and seconds are the author's for either lead. Which lead applies is read from the entry by the compiler when none is written.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-guard` checks that both soles stay from `set` to the end and that the fighter stands. The gloves before the face are not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.step

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.footwork` with the author's own clock moves under the held gloves, for one step or a whole combination.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Phases, footfalls, lift and gloves are supplied whole. The template joins them and names `set` as the decisive instant.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `strike-step-one` and `strike-step-two` check soles that stay from the guard to the first lift and that travel 0.3 m and 0.6 m by the end. Raised gloves on the way are not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.defend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The clock comes from `Weapon.defend`, which reads the partner's placed attack, and the author's movements play on its instants over the entered stance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind names the answer, the movements are the author's and the reaction's seconds are given. The instant of the attack is found by the compiler on the partner's clock.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-defend-cover` checks read, set and recovery in order against a jab, and `strike-defend-unplaced` expects a refusal without one. Whether the cover stops the fist is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.punch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One weapon strike of the chosen hand, the author's body and the other glove's guard share the private `blow` clock. Every named hand punch of this file is a call of it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Windup, elbow, speeds, seconds and body are given, and the technique only selects the surface of the hand. Without a fixed lead the strike is declared for both sides and the compiler takes the one the stance has.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-punch-straight` checks launch, impact and recovery in order and the left fist on the partner's sternum. The case `strike-punch-beyond-reach` expects a refusal on the elbow for a partner 5 m away.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.closeStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared `blow` drives the forehead, the back of the hand or the elbow, and the named elbows, the headbutt and the spinning strikes call it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The technique selects only the striking part. Windup, line, speeds and body are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-closeStrike` throws a rising elbow of the lead arm and checks the order, the elbow on the chin and a forearm folded past 120 degrees at `impact`.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.knee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared `blow` drives a knee over the author's one-leg support or clinch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leg, windup, line, speeds and body are given, and the lift of the thigh is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-knee` checks the right knee on the abdomen with the right foot off the floor. The case `strike-knee-shadow` expects a refusal on `at` when there is nobody to strike.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.kick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared `blow` drives the shin of a round kick or the ball of the foot of a push kick.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The technique selects the surface, and chamber, line, speeds and supporting foot are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-kick` checks a round kick's launch, impact and recovery in order and a right foot above the floor at the impact. Which part of the shin meets the body is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.footStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared `blow` drives the heel, or the sole for a crescent, a stomp and a sweep. Side, back, hook and axe kicks call it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The technique selects heel or sole, and everything else is given by the author.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-footStrike` checks a side kick of the lead leg with the left heel on the abdomen and the foot off the floor.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the straight punch of the lead hand, the first beat of most combinations.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hand and technique are fixed by the name, and all other members pass to `punch`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-jab` checks the order, the left fist on the chin and an elbow bent 5 to 25 degrees at `impact`.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cross

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the straight punch of the rear hand, which follows a jab.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only the hand and the technique are fixed. The turn of the hips that drives it is part of the author's body and layers.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-cross` checks the order, the right fist on the chin and an elbow bent 5 to 25 degrees at `impact`.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadHook

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the arcing punch of the lead hand and leaves the other glove at the guard as `punch` does.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The arc comes from the author's windup, elbow and direction. The template fixes hand and technique only.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-leadHook` checks the left fist on the chin with the elbow bent 70 to 100 degrees.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearHook

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the arcing punch of the rear hand for the end of a combination.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hand and technique are fixed, and windup, elbow and direction pass through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-rearHook` checks the right fist on the chin with the elbow bent 70 to 100 degrees.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadUppercut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the rising punch of the lead hand at close range.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rise is written in the author's windup and direction. The template fixes hand and technique.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-leadUppercut` checks the left fist on the chin with the elbow bent 60 to 100 degrees. That the fist comes from below is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearUppercut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the rising punch of the rear hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hand and technique are fixed, and the author writes where the fist drops to first.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-rearUppercut` checks the right fist on the chin with the elbow bent 60 to 100 degrees. That the fist comes from below is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.chainPunch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the lead hand's vertical fist, played in alternation with `rearChainPunch`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hand and technique are fixed. The upright fist is the author's brace, since the technique itself selects only the surface.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-chainPunch` checks the order and the left fist on the sternum. The upright thumb and a chain of several punches are not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearChainPunch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the rear hand's vertical fist that answers `chainPunch`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hand and technique are fixed, and the line down the centre is the author's target.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-rearChainPunch` checks the order and the right fist on the sternum.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.backfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is a punch of the lead hand that lands the back of the hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The technique changes the surface to the hand's back, and the wrist's bend is the author's brace.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-backfist` checks the order and the skin of the left hand's back on the chin.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.hammerfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is a punch of the rear hand that comes down on the target.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template fixes hand and technique, and the fall is written in the author's raised windup.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-hammerfist` checks the right fist on the sternum, an elbow bent 30 to 90 degrees and a fist lower at `impact` than at `chamber`. The little-finger side of the fist is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.palmHeel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is a straight blow of the rear hand that lands the palm.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The technique changes the surface to the palm. The open fingers are a layer the author supplies.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-palmHeel` checks the right palm on the chin with the elbow bent 5 to 25 degrees. Open fingers are not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.horizontalElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the rear arm's level elbow, thrown inside punching range.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Arm and technique are fixed, and the level line is in the author's windup and direction.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-horizontalElbow` checks the right elbow on the chin with the forearm folded past 120 degrees. A level path is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.risingElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the rear arm's elbow driven upward.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Arm and technique are fixed, and the author's windup below the target makes it rise.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-risingElbow` checks the right elbow on the chin with the forearm folded past 120 degrees. That the elbow climbs is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.descendingElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the rear arm's elbow brought down from above.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Arm and technique are fixed, and the raised windup is the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-descendingElbow` checks the elbow on the chin, a forearm folded past 120 degrees and an elbow lower at `impact` than at `chamber`.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.support` on the author's contacts turns the trunk under the rear elbow, through the private `spinning` body that the turning kicks share.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The author gives the turn's side and the bearing contacts. Half a turn at the chamber and a full turn at the impact are what a spin means, and the pivot on the foot is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-spinningElbow` checks the elbow on the chin with the forearm folded past 120 degrees. The full turn of the body is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningBackfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same turning support carries the back of the rear hand to the target.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Turn side, contacts, windup and speeds are given, and the two trunk turns are fixed by the name.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-spinningBackfist` checks the right hand's back on the chin. The full turn of the body is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.headbutt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A close strike drives the forehead with no limb of its own, so arms may clinch in the author's body or layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Technique is fixed, and target, windup and speeds are the author's. The bend of neck and trunk is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-headbutt` checks the order and the forehead on the partner's nose bridge.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.sideKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the lead leg's foot strike with the heel to the side.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leg and technique are fixed, and the chamber, the line and the supporting foot are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-sideKick` checks the left heel on the abdomen with the left foot off the floor. Hips turned to the side are not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.backKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the rear leg's foot strike with the heel to the back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leg and technique are fixed. The turned body belongs to the author's `body`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-backKick` checks the right heel on the abdomen with the right foot off the floor. A back turned to the target is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.hookKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the lead leg's heel drawn back across the target.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leg and technique are fixed, and the hooking path is in the author's windup and direction.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-hookKick` checks the left heel on the abdomen with the left foot off the floor. The hooking path is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.crescentKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the rear leg's sole swung across the target.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leg and technique are fixed, and the swing's start and direction are given by the author.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-crescentKick` checks the right sole on the abdomen with the right foot off the floor. The arc is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.meiaLuaDeFrente

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the rear crescent under its capoeira name, so a roda can name its own moves.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It fixes the same leg and technique as `crescentKick` and passes the rest.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-meiaLuaDeFrente` checks the right sole on the abdomen with the right foot off the floor. The arc is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.armada

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `spinningHookKick` under its capoeira name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

All members pass through to the turning kick.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-armada` checks the right heel on the abdomen with the right foot off the floor. The full turn is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.axeKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the rear leg's heel that drops onto the target.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leg and technique are fixed, and the height it falls from is the author's windup.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-axeKick` checks the right heel on the sternum, the foot off the floor and a heel lower at `impact` than at `chamber`.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.stomp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the rear foot's sole driven down onto something low.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leg and technique are fixed, and the lift before the stamp is the author's windup.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-stomp` checks the right sole on the partner's left instep and a sole lower at `impact` than at `chamber`.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.legSweep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the lead foot's sole swept low into a partner's foot.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leg and technique are fixed, and the low line is the author's windup and direction.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-legSweep` checks the left sole on the partner's right heel. The partner's fall belongs to another action and is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningHookKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The turning support carries the rear leg's hook kick, and `armada` reuses it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Turn side, contacts, windup and speeds are given, and the two trunk turns are fixed by the name.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-spinningHookKick` checks the right heel on the abdomen with the right foot off the floor. The full turn is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.roundKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the rear leg's round kick with the shin.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leg and technique are fixed, and the turn of the hips is in the author's body.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-roundKick` checks the order and a right foot off the floor at `impact`. The shin on the abdomen is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.switchKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the round kick of the lead leg after the feet have changed places. The change itself is the author's footwork before it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leg and technique are fixed and the other members pass through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-switchKick` checks the order and a left foot off the floor at `impact`. The switch of the feet is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.pushKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the lead leg's push with the ball of the foot.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leg and technique are fixed, and the chamber, the line and the speeds are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-pushKick` checks the ball of the left foot on the abdomen with the foot off the floor.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.teep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the rear leg's push kick as Thai boxing does.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Leg and technique are fixed and the other members pass through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-teep` checks the ball of the right foot on the abdomen with the foot off the floor.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `knee` with the lead leg.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only the leg is fixed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-leadKnee` checks the left knee on the abdomen with the left foot off the floor.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `knee` with the rear leg.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only the leg is fixed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-rearKnee` checks the right knee on the abdomen with the right foot off the floor.

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jumpingSideKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A takeoff, a ballistic arc and a landing carry one weapon strike of the heel, and its events keep the names that every blow uses.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Apex, feet, windup, speeds and landing seconds are given. The impact stands at the flight's own `apex` event, so the seconds in the air are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-jumpingSideKick` checks launch, impact and recovery in order, the left heel on the abdomen and the right foot off the floor as well.
