# src/templates/expression/expressive/AutoMovieMotionHumanGestureApplause.ts#AutoMovieMotionHumanGestureApplause.clap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A clap is one hand beat with a repeated stroke of both arms. The struck hand moves a little toward the middle and the striking one lands against it: both goals name one place before the chest, for facing palms. Each landing is a named event. The form picks the height.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The striking goal is the place of the struck palm with an authored slant of the fingers, so nobody computes where the hands meet. The three places are in body shares, each of them the author's to change, and count and cycle go to the stroke unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three presets play as `gesture-clap-polite`, `-enthusiastic` and `-single` with either striking hand. The palms must meet at every named clap, a cycle apart, stand 0.9 breadths of the hand or more apart at the start and the end, and stay below the shoulder in the low form. The smile and the lowered brow of their presets are read too. `gesture-clap-overhead` states all three places from the crown and asks for a clap above it. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureApplause.ts#AutoMovieMotionHumanGestureApplause.slowClap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The slow clap is the same struck arrangement as a clap from a wider pair of open places, with its own name for casting and its own preset of tempo and face.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Opening wide is an authored place, not a scaled version of the ordinary clap. The slower fall of the hands follows from the longer authored cycle when the compiler plans the stroke.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-clap-slow` requires the palms to meet at each of three claps 1.2 s apart and to stand at least 2.8 breadths of the hand apart at the first and the last instant, which the ordinary clap does not reach. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureApplause.ts#AutoMovieMotionHumanGestureApplause.cheer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A hand phrase of two fists goes up, drops and pumps. Under it lies the entered body, a footwork base that sinks the hips with each drop when a dip is stated, or a takeoff base with a flight arc and a landing when a hop is asked. The first pump and the takeoff are one instant. After the landing a crouch dips the body with each drop that is left.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The time in the air is the length of the flight operation, which the compiler derives from the authored apex under gravity. The template lists the beats by the authored count and gives each drop the dip if the author states one. With a hop the first drop is the crouch of the jump, whose depth the compiler finds from the height. It never turns a height into seconds. Both places of the fists are the author's to change.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-cheer-bouncing` checks both fists above the crown at each pump and 1.35 breadths of the hand or more lower at the first drop, hips that sink by the dip, and planted feet. `gesture-cheer-hopping` checks feet off the floor halfway, a flight that lasts twice the free fall from the apex, a landing before the second pump, hips that sink by the dip with the second drop and a standing end. `gesture-cheer-seated` states neither a dip nor a hop and asks for hips that stay on the seat. A unit test checks the base each of the three is laid on. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureApplause.ts#AutoMovieMotionHumanGestureApplause.fistPump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One closed hand strokes from beside the head down to the ribs and up again in a hand beat whose lowest instants are named events. A lean and a grin come from the shared body part.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two ends are fist places mirrored for the side, and the author may change either. The stroke's count and cycle are the author's, and the speed of the pull is whatever the compiler needs to join them in that time.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-fist-pump` requires the right wrist to fall 1.35 breadths of the hand or more to the named low instant and to rise as far again, with the fingers folded at both ends and the left hand still. The order of the pull and the hold is checked. `gesture-fist-pump-overhead` states both places anew and asks for a fist over the crown that comes down to between the crown and the shoulder. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureApplause.ts#AutoMovieMotionHumanGestureApplause.rubHands

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both hands stroke in one beat. The lower one slides about a place before the chest, the chin or the mouth, and the upper one slides about the same place the other way, facing it, with contact goals at both ends. The form picks the place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The authored slide becomes offsets along the fingers, half of it for each hand and in opposite ways. That splits the author's own distance between two frames. The contact between the palms is kept by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three `gesture-rub-hands-*` cases of the presets play each with alternating upper hands. The palms may never part farther than the slide, must be a slide apart at the ends, and the upper one must have moved at half a rub. The hands lie before the mouth or below the chin as the form says, and the warming breath shows. `gesture-rub-hands-low` moves the middle of the rubs and asks for palms below the chest. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
