# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.wave

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A wave is one beat of the hand phrase whose stroke goes between the two ends of the chosen arc. `Secondary.follow` lets each hand trail its forearm, and an alternating `Pose.add` on the spine sways the trunk when asked. Both run on the instants of the strokes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The trail's frequency and damping, the sway, the count and the cycle go to the primitives as the author states them. The arc's ends are authored places for one hand, mirrored by `handPlace` for the other. The lag of the hand is simulated by the compiler. What the author states in `at` and `to` replaces that part of either end.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `gesture-wave-*` cases play every preset with alternating hands. Fingers must stand above the wrist, at the ribs for the subtle one, above the crown for the enthusiastic one and above the shoulder otherwise. Half an arc later the fingertip must have gone outward, or, in the turning wave, the thumb round. In the three waves with a trail the hand must be bent at least 5 degrees more toward the little finger on the way back than at the same place on the way out, which a stiff hand is not. The other hand rests and the smile shows. `gesture-wave-both-hands` checks two mirrored hands and the trunk's sway to each side. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.farewellTurnAndWave

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two hand beats, two looks at the person left and one walk share a clock. The walk of `Step.prepareWalk` is the base from the end of the first wave, so the body turns as its route does. The second look may recruit the trunk, and it fades as the last wave ends.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The instants on the way are parts of the length the walk operation reports, at shares the author states, and the phases between them are `split` remainders. The compiler measures the walk and subtracts. The template evaluates no duration, distance or turn.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-farewell` leaves a person two metres ahead by a walk behind the performer. It checks the order of both waves and the lowered hand, raised fingers at each wave, a head turned to the person at the first wave and back over the shoulder at the last one and away again after it, feet that stay until the first wave is over and then go to the end of the walk, a hand below the hip before the end, and a standing end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.bow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The primitive `Trunk.lean` inclines the trunk with its rise and fall on the instants of a hand gesture. The arms option picks the hands' contacts. Sliding palms are two beats: on the outer thighs at `laid` and on the front of the thighs or on the knees once the trunk is down. The others are one: one hand on the other before the belly, one on the chest, or both joined. The contacts are sites, so the hands follow the body. Broken: between its two beats a sliding palm is declared to touch at both ends and not along the thigh, in `bow` of `AutoMovieMotionHumanGestureGreeting.ts`, where the `@todo` stands. Repair: declare the path on the skin once a contact can state one between two of its places.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The authored degrees and the thigh shares the hips move back go to the lean, negated once because the shift points ahead. The seconds down are divided once, by an authored share, between the hands coming to the thighs and sliding on them. How hips and spine share the angle, and how the body balances over the feet, is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `gesture-bow-*` cases play each depth with one of four arm forms. The line from the hips to the neck must lean forward by the stated angle, with the neck ahead of the hips. Sliding palms must meet the outer thighs at `laid` and the front of the thighs or the knees through the bow, and the other forms keep their palm contact. Both feet stay planted and the crown returns to its height within the film's tolerance of a site. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.curtsy

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The base of `Base.footwork` sets one foot behind the other, sinks and raises the hips on named instants and brings the foot back. Over it, the hands spread in a held phrase beat or take the skirt by two `materialGrip` operations, and `Pose.add` dips the head.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The back foot's mark is a `proportional` frame from its own sole as the curtsy begins, in the author's shares of foot length and hip width with a mirror sign. The depth and the clearance are the author's. Knee bends and balance are solved by the compiler. The author's `hands` replaces any part of the place of the spread hands.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `gesture-curtsy-light` and `gesture-curtsy-formal` use opposite feet. They check the order of the step, the depth and the rise, a sole 0.8 lengths of the hand or more behind the other, hips that fall by the stated depth, the stated dip of the head, and both soles back where they stood. `gesture-curtsy-cloth` takes a loose cloth by two corners in the skirt's place and checks that both grips hold it, lift it and are open again at the end. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.raiseHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The raised hand is one held beat. The form names its place: straight over the shoulder, beside the ear, or up and out ahead for a taxi. Everything else comes from the shared hand gesture, including the way back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two raised arms are a direction out of the acting shoulder and a share of the arm's length, and the hesitant hand is a place at the ear's site. The template looks one up, puts the author's `at` over it and adds the side. The compiler measures the arm and bends it as the share asks.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-raise-classroom` requires the fingertip a hand's length above the crown through the hold and the wrist a whole arm's length from the shoulder. `gesture-raise-tentative` requires the hand above the shoulder but the palm below the crown. `gesture-raise-hailTaxi` requires it up, ahead, to the outside and at the stated share of the arm. `gesture-raise-tired` changes the place to a half-stretched arm that leans in. The unasked hand is still in all four. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.stopPalm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held beat sets a spread hand ahead of the acting shoulder with the palm turned away from the performer. The preset adds a stern face through the shared body part of a gesture.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place is the acting arm stretched straight ahead to an authored share of its length, stated once for both hands, and the author's `at` replaces any part of it. The three times of the preset are the author's to replace, and the template derives no speed from them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-stop-palm` uses the left hand with the preset. Through the hold the palm must be at 95 hundredths of the arm's length from the shoulder, 1.85 lengths of the hand or more ahead of it, face straight ahead within the attitude tolerance, and have the fingers up. The brow must be lowered at the stroke and the right hand still. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.beckon

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A call with the hand is a held hand beat whose fingers and wrist curl by a repeated `Pose.add`. A call with the head needs no hand: one repeated `Pose.add` on the head plays on a clock of its own with the same instants.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The curl is written to the finger joints the form names, and the toss gives one authored angle to three axes with the sign of the asked side. The calls last as many authored cycles as asked, as a `paced` length. The author's `at` replaces any part of the hand's place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Three `gesture-beckon-*` hand cases check that the index has bent by the stated degrees at the first call's fullest, that the little finger has too unless only the index calls, and that the palm faces up or down as the form says. `gesture-beckon-headJerk` checks the head's three angles and two still hands. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.salute

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A military salute is one held beat of the index fingertip on the temple. The casual one is two beats: two fingers touch off there and flick away. An authored brim frame takes the temple's place in every form.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each form is the fingertip on the chosen landmark's own point, the finger's direction and the palm's facing. The template swaps the landmark, mirrors the side and puts the author's `at` and `to` over the places. The arm's shape and its clearance from the face are found by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The two military cases require the fingertip to meet the temple through the hold, with the back of the hand up or the palm ahead. `gesture-salute-casualTwoFinger` requires the left index tip to meet the temple at first and to leave it by 0.8 lengths of the hand or more. `gesture-salute-brim` requires the fingertip on the point of a named brim on all three axes within the site tolerance. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
