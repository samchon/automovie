# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.wave

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A wave is one beat of the hand phrase whose stroke goes between the two ends of the chosen arc. `Secondary.follow` lets each hand trail its forearm, and an alternating `Pose.add` on the spine sways the trunk when asked. Both run on the instants of the strokes.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The trail's frequency and damping, the sway, the count and the cycle go to the primitives as the author states them. The arc's ends are authored places for one hand, mirrored by `handPlace` for the other. The lag of the hand is simulated by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `gesture-wave-*` cases play every preset with alternating hands. Fingers must stand above the wrist, at the ribs for the subtle one, above the crown for the enthusiastic one and above the shoulder otherwise. Half an arc later the fingertip must have gone outward, or, in the turning wave, the thumb round. The other hand rests and the smile shows. `gesture-wave-both-hands` checks two mirrored hands and the trunk's sway to each side.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.farewellTurnAndWave

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two hand beats, two looks at the person left and one walk share a clock. The walk of `Step.prepareWalk` is the base from the end of the first wave, so the body turns as its route does. The second look may recruit the trunk, and it fades as the last wave ends.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The instants on the way are parts of the length the walk operation reports, at shares the author states, and the phases between them are `split` remainders. The compiler measures the walk and subtracts. The template evaluates no duration, distance or turn.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-farewell` leaves a person two metres ahead by a walk behind the performer. It checks the order of both waves and the lowered hand, raised fingers at each wave, feet that stay until the first wave is over and then go two metres or more, a hand below the hip before the end, and a standing end.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.bow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The primitive `Trunk.lean` inclines the trunk with its rise and fall on the instants of a hand gesture. The arms option picks the hands' contacts: palms on the thighs, one hand on the other before the belly, or one on the chest. The contacts are sites, so the hands follow the inclined trunk.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The authored degrees and the thigh shares the hips move back go to the lean, negated once because the shift points ahead. How hips and spine share the angle, and how the body balances over the feet, is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `gesture-bow-*` cases play each depth with one of the three arm forms. The neck must be ahead of the hips by the share of the trunk's length that the stated angle gives, the stated palm contact must hold through the bow, both feet stay planted and the crown returns to its height within 2 cm.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.curtsy

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The base of `Base.footwork` sets one foot behind the other, sinks and raises the hips on named instants and brings the foot back. Over it, the hands spread in a held phrase beat or take the skirt by two `materialGrip` operations, and `Pose.add` dips the head.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The back foot's mark is a `proportional` frame from its own sole as the curtsy begins, in the author's shares of foot length and hip width with a mirror sign. The depth and the clearance are the author's. Knee bends and balance are solved by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `gesture-curtsy-light` and `gesture-curtsy-formal` use opposite feet. They check the order of the step, the depth and the rise, a sole 15 cm or more behind the other, hips that fall by the stated depth, the stated dip of the head, and both soles back where they stood. `gesture-curtsy-cloth` takes a loose cloth by two corners in the skirt's place and checks that both grips hold it, lift it and are open again at the end.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.raiseHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The raised hand is one held beat. The form names its place: straight over the shoulder, beside the ear, or up and out ahead for a taxi. Everything else comes from the shared hand gesture, including the way back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each form is a constant place in shares of the arm and shoulder or from the ear's site. The template only looks one up and adds the side. Whether the arm must straighten follows from the body in the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-raise-classroom` requires the fingertip 20 cm above the crown through the hold. `gesture-raise-tentative` requires the hand above the shoulder but the palm below the crown. `gesture-raise-hailTaxi` requires it up, ahead and to the outside. The unasked hand is still in all three.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.stopPalm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One held beat sets a spread hand ahead of the acting shoulder with the palm turned away from the performer. The preset adds a stern face through the shared body part of a gesture.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place is measured from the live shoulder site in forearm shares, stated once for both hands. The three times of the preset are the author's to replace, and the template derives no speed from them.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gesture-stop-palm` uses the left hand with the preset. Through the hold the palm must be 35 cm or more ahead of the shoulder, face ahead, and have the fingers up. The brow must be lowered at the stroke and the right hand still.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.beckon

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A call with the hand is a held hand beat whose fingers and wrist curl by a repeated `Pose.add`. A call with the head needs no hand: one repeated `Pose.add` on the head plays on a clock of its own with the same instants.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The curl is written to the finger joints the form names, and the toss gives one authored angle to three axes with the sign of the asked side. The calls last as many authored cycles as asked, as a `paced` length.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Three `gesture-beckon-*` hand cases check that the index has bent by the stated degrees at the first call's fullest, that the little finger has too unless only the index calls, and that the palm faces up or down as the form says. `gesture-beckon-headJerk` checks the head's three angles and two still hands.

# src/templates/expression/expressive/AutoMovieMotionHumanGestureGreeting.ts#AutoMovieMotionHumanGestureGreeting.salute

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A military salute is one held beat of the index fingertip at the temple. The casual one is two beats: two fingers touch off there and flick away. An authored brim frame takes the temple's place in every form.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each form is a fingertip place measured from the chosen landmark, the finger's direction and the palm's facing. The template swaps the landmark and mirrors the side. The arm's shape and its clearance from the face are found by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The two military cases require the fingertip within 6 cm of the temple through the hold, with the back of the hand up or the palm ahead. `gesture-salute-casualTwoFinger` requires the left fingers to leave the temple by 15 cm or more. `gesture-salute-brim` requires the finger above and ahead of the temple at a named brim.
