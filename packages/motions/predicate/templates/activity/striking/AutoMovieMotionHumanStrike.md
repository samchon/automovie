# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.stageBladeFootwork

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.footwork` with a first and a following foot carries an optional trunk lean. A chosen instant is also named `propCue`, so a blade can move on a footfall.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A direction alone steps with the near foot first, by half shoulder widths, and reads the leading foot from the entered stance when none is written. Marks, lift, seconds and lean of the author's own play instead. The weight between the soles is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `blade-footwork-forward`, `-back`, `-left` and `-right` ask for the four instants in order and for both soles 1.05 to 1.25 half shoulder widths the stated way. The case `strike-stage-blade-footwork` plays marks of the author's own. The trunk lean is not asked. The repair is a promise on the bend of the spine.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.enGarde

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.guard` in the middle line under the name fencers use, and a lunge or a parry follows from it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template fixes only the guard's name. Goal, raise and hold pass through as they are given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `blade-en-garde` asks for a blade that points ahead and up, a sword still held at the end and a standing fencer. The line toward an opponent's body is not asked. The repair is an `aim` promise with a partner.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.cut` from above, the vertical cut a scene asks for most.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line is what the name means, and it runs down as the performer sees the target. Everything else passes through.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `blade-strike-cut` asks for the order of the stroke, for an edge that comes down onto the target and for a sword still held.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.lunge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared `Fencing.thrust` takes a long step of the front foot as its footwork, so foot and point land on the same instant and the fencer comes back to the stance.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The travel is seven tenths of the performer's own leg unless metres are given, and the leading foot is read from the entered stance when none is written. How far the body carries the arm is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `blade-lunge` and `blade-lunge-authored` put the target 1.8 m ahead, past a standing arm and blade. They ask for the point on it at `stroke`, for a front foot 0.45 to 0.75 m ahead that comes back to its place, and for a stand at the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.riposte

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Fencing.thrust` under the name of the answer to a parry, over whatever hold the parry left.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every member of the thrust passes through unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `blade-bind-then-riposte` plays it out of a bind and asks for the point on its target at `stroke` and a held sword.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.parry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A held tool's working line and one arm reach of that tool bring the blade to a line, over an entered stance that must already hold it. The line is a frame, a share of a partner's blade or one of four lines by name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A name stands the blade before one side of the breast, up or down, with the hilt in lengths of the performer's arm. The forte meets the partner's foible unless other shares are given. The meeting of two moving blades is a live target that the compiler follows.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Five cases from `blade-parry-highOutside-right` to `blade-parry-highOutside-left` ask for a blade that stands up or hangs down, a hilt out before the side it closes and a held sword, until the end. In `blade-thrust-parried-and-taken` a partner parries a real thrust, whose point never comes to the breast. Whether the two blades touch is not asked. The repair is a promise on two shares of two blades.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.bind

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the parry held on, renamed so that a scene can cut from one to the other.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It passes the parry's members through and adds nothing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `blade-bind-then-riposte` asks for a blade that stays through the stated 0.6 s. Pressure between two blades is not asked. The repair is a promise on a contact between two props.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.taken

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parry's private `meet` form follows the blade that stopped the attack, and the phase lasts until a named action of the partner ends.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stopping action and the freeing action are given, and the foible lies on the partner's forte unless other shares are. The seconds of the bind are read from the partner's clock by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `blade-thrust-parried-and-taken` asks for thrust, parry and release in order, a point that stays off the breast and a held sword. The case `blade-taken-unplaced` expects a refusal when no such parry is placed.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The parts of `Guard.take` set the feet and the torso, and `Guard.hold` brings both gloves up. `fightingGuard` calls it with a stance of its own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Foot marks, glove marks, depth, tuck and seconds are the author's for either lead. Which lead applies is read from the entry by the compiler when none is written.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

It is played through `fightingGuard` in the case `strike-guard` and before every blow of the file. Marks of the author's own are not played here; the repair is a case that gives them.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.fightingGuard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `guard` with the feet, the gloves, the knees and the turn of a fighter. Every blow, step and defence of a bout starts from it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The soles are placed in hip and half shoulder widths on the line to the opponent, the gloves by the performer's own ears, jaw and shoulders, and the knees and the shoulders turn by degrees. All of it is authored form for every body. The opponent, the lead, the seconds and the gloves can be given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-guard` asks for soles that stay from `set` to the end, a left foot 2.2 to 2.4 half shoulder widths in front, both fists ahead of the jaw and no lower than it, and a fighter who stands.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.step

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Base.footwork` with the author's own clock moves under the held gloves, for one step or a whole combination.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Phases, footfalls, lift and gloves are supplied whole. The template joins them and names `set` as the decisive instant.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `strike-step-one` and `strike-step-two` ask for soles that stay from the guard to the first lift and that travel 0.3 m and 0.6 m by the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.fightingStep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.footwork` under held gloves moves the near foot and then the other one, once or several times, so that a bout can close, leave and circle.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Direction, count, length in half shoulder widths, seconds and lead are given or keep their written defaults. Which foot goes first follows from the direction and the lead, and the compiler reads the lead from the entry when none is written.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `strike-fighting-step-left-forward` to `strike-fighting-step-right-right` play every direction from both stances. They ask both soles to go the stated way by one to 1.3 half shoulder widths and both fists to stay above the shoulders.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.defend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The clock comes from `Weapon.defend`, which reads the partner's placed attack. On its instants play a reach, a carried head or a raised leg with the limb offered to the blow, or movements of the author's own, over the entered stance.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A kind alone places the hand, the elbow, the knee or the head by the defender's own regions and measures, on the side the compiler finds the blow to come to. The attacked region, the outcome and the seconds can be given. The instant of the attack is found by the compiler on the partner's clock.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Eight cases from `strike-defend-cover` to `strike-defend-sway` answer a jab, a cross, a hook or a round kick. Each asks for a defence set before the impact, for a punch that never comes to its mark, and for the defence's own place: hands on the cheeks, a palm a forearm before the chin, a fist over the temple, an elbow on the ribs, a knee at the hip over a folded shin, or a crown gone sideways, down or back by its own radii. Where a round kick lands on a check or a block is not asked; the repair is a promise on the shin. `strike-defend-authored` plays the author's own movement and `strike-defend-unplaced` expects a refusal without an attack.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.punch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One weapon strike of the chosen hand, the body and the other glove's guard share the private `blow` clock. Every named hand punch of this file is a call of it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A technique alone brings its chamber, elbow, way through the target, turn of the shoulders, speed and seconds, in degrees and shares of the arm. A windup of the author's own replaces them. Without a fixed lead the strike is declared for both sides and the compiler takes the one the stance has.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-punch-straight` plays a windup of the author's own and asks for launch, impact and recovery in order and the left fist on the partner's sternum. The case `strike-punch-beyond-reach` expects a refusal on the elbow for a partner 5 m away.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.closeStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared `blow` drives the forehead, the back of the hand or the elbow, and the named elbows, the headbutt and the spinning strikes call it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A technique alone chambers the elbow where the upper arm points in degrees, or the hand in shares of the arm. The author's own windup replaces it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-closeStrike` throws a rising elbow of the lead arm and asks for the order, the elbow on the chin from below and a forearm folded past 120 degrees at `impact`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.knee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared `blow` drives a knee over the entered stance, a one-leg support or a clinch.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The chamber lies in shares of the thigh and the shank before the hip, unless the author gives another. The lift of the thigh is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-knee` asks for the right knee on the abdomen from below with the right foot off the floor. The case `strike-knee-shadow` expects a refusal on `at` when there is nobody to strike.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.kick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared `blow` drives the shin of a round kick or the ball of the foot of a push kick.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A technique alone chambers the foot in shares of the thigh and the shank before the hip and brings its speed and seconds, unless the author gives another windup.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-kick` asks for a round kick's launch, impact and recovery in order, the right shin on the abdomen and the foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.footStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The shared `blow` drives the heel, or the sole for a crescent, a stomp and a sweep. Side, back, hook and axe kicks call it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A technique alone chambers the foot in shares of the leg, turns the body in degrees on the ball of the standing foot where the kick needs it, and brings its speed and seconds, unless the author gives another windup.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-footStrike` asks for a side kick of the lead leg with the left heel ahead onto the abdomen and the foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jab

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the straight punch of the lead hand, the first beat of most combinations.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `strike-row-jab` and `strike-row-jabSouthpaw`, one for each lead, ask for the order, the lead fist ahead onto the chin and an elbow bent 5 to 25 degrees at `impact`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cross

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the straight punch of the rear hand, which follows a jab.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-cross` asks for the order, the right fist ahead onto the chin and an elbow bent 5 to 25 degrees at `impact`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadHook

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the arcing punch of the lead hand and leaves the other glove at the guard.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-leadHook` asks for the left fist on the chin from the left, with the elbow bent 70 to 100 degrees.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearHook

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the arcing punch of the rear hand for the end of a combination.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-rearHook` asks for the right fist on the chin from the right, with the elbow bent 70 to 100 degrees.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadUppercut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the rising punch of the lead hand at close range.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-leadUppercut` asks for the left fist on the chin from below, with the elbow bent 60 to 100 degrees.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearUppercut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the rising punch of the rear hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-rearUppercut` asks for the right fist on the chin from below, with the elbow bent 60 to 100 degrees.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.chainPunch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the lead hand's fist along the midline, played in turn with `rearChainPunch`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-chainPunch` asks for the order and the left fist ahead onto the sternum, and `strike-chain-of-punches` for four punches in turn on one mark. The upright thumb is not asked; the repair is a promise on the hand's own axis.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearChainPunch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the rear hand's fist along the midline, which answers `chainPunch`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-rearChainPunch` asks for the right fist ahead onto the sternum, and `strike-chain-of-punches` for four punches in turn on one mark. The upright thumb is not asked; the repair is a promise on the hand's own axis.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.backfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The back of the lead fist swings out from before the other shoulder.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-backfist` asks for the back of the left hand on the chin, coming from the performer's right.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.hammerfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The rear fist falls from over the head.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-hammerfist` asks for the right fist on the sternum, lower than at its chamber, with the elbow bent 30 to 90 degrees.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.palmHeel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The heel of the rear palm goes straight ahead with the hand open.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-palmHeel` asks for the right palm ahead onto the chin and an elbow bent 5 to 25 degrees. The open hand is not asked; the repair is a promise on the fingers' bend.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.horizontalElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The rear elbow sweeps across the line.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-horizontalElbow` asks for the right elbow on the chin from the right with the arm folded past 120 degrees.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.risingElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The rear elbow comes up under the target.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-risingElbow` asks for the right elbow on the chin from below with the arm folded past 120 degrees.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.descendingElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The rear elbow comes down onto the target.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-descendingElbow` asks for the right elbow on the chin from above with the arm folded past 120 degrees.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The body turns once on the ball of the front foot and the rear elbow arrives with the turn.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-spinningElbow` asks for one turn of the shoulders and the right elbow on the chin with the arm folded past 120 degrees.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningBackfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The body turns once on the ball of the front foot and the back of the rear fist arrives with the turn.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-spinningBackfist` asks for one turn of the shoulders and the back of the right hand on the chin.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.headbutt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The forehead goes ahead from a head's radius behind its place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-headbutt` asks for the forehead ahead onto the bridge of the nose.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.sideKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The lead hip turns over the standing foot and the heel goes along the line.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-sideKick` asks for the left heel ahead onto the abdomen and the foot off the floor. The turned hip is not asked; the repair is a promise on the body's facing at `impact`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.backKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The body turns its back on the standing foot and the rear heel goes along the line.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-backKick` asks for the right heel on the abdomen and the foot off the floor. The turned back is not asked; the repair is a promise on the body's facing at `impact`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.hookKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The lead leg goes past the target and its heel comes back across it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-hookKick` asks for the left heel on the abdomen, coming toward the performer's left, and the foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.crescentKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The rear leg goes out and its sole sweeps in across the target.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-crescentKick` asks for the right sole on the abdomen, coming toward the performer's left, and the foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.meiaLuaDeFrente

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is capoeira's name for the crescent of the rear leg, played out of a ginga.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-meiaLuaDeFrente` asks for the right sole on the abdomen, coming toward the performer's left, and the foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.armada

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is capoeira's name for the spinning hook kick, played out of a ginga.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-armada` asks for one turn of the shoulders, the right heel on the abdomen and the foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.axeKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The rear leg rises over the target and the heel falls onto it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-axeKick` asks for the right heel on the sternum from above and the foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.stomp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The rear knee rises and the sole goes down onto a target on the floor.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-stomp` asks for the right sole on the partner's foot from above.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.legSweep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The lead sole reaps in close to the floor.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-legSweep` asks for the left sole on the partner's heel, coming toward the performer's right.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningHookKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The body turns once on the ball of the front foot and the rear heel comes across with the turn.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-spinningHookKick` asks for one turn of the shoulders, the right heel on the abdomen and the foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.roundKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The rear shin comes round from a folded knee.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `strike-row-roundKick` and `strike-row-roundKickSouthpaw`, one for each lead, ask for the order, the shin on the abdomen and the kicking foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.switchKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the round kick of the lead leg.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-switchKick` asks for the order, the left shin on the abdomen and the foot off the floor. The feet that change places first are neither played nor asked; the repair is a switch of the stance before the kick.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.pushKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The lead knee comes up and the ball of the foot pushes along the line.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-pushKick` asks for the ball of the left foot ahead onto the abdomen and the foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.teep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the push kick of the rear leg.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-teep` asks for the ball of the right foot ahead onto the abdomen and the foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.leadKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the knee of the leg in front.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-leadKnee` asks for the left knee on the abdomen from below and the foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.rearKnee

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the knee of the leg behind.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The name fixes the limb and the technique, whose authored form in degrees and the performer's own measures it brings. The target, the outcome, the lead and the pace are given, and a windup of the author's own replaces the form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-rearKnee` asks for the right knee on the abdomen from below and the foot off the floor.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jumpingSideKick

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both feet push off, one strike of the heel plays over the flight to its top, and a landing absorbs the fall. A stand can follow.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The push of half a leg's length, the chamber in shares of the leg and the seconds are the kick's own unless given. The time of flight follows from the height and is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `strike-row-jumpingSideKick` asks for the order, the left heel on the abdomen and a right foot off the floor at `impact`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
