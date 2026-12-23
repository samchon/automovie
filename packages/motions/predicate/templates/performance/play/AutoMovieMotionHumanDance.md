# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.partyGroove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Groove.clock` names the beats, `Base.footwork` lands the feet on them, `Groove.over` moves hips, knees, shoulders, arms and head, and `Reach.arm` with `Hand.emblem` brings the hands up for a snap.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tempo, the bars and the energy are parameters, and a whole routine of the author's can stand in for the rows of the exported table `PARTY`. The function repeats the routine and counts quarters of a beat.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dance-party-step` asks for the left foot out on one and home on four, and both dance cases of this function ask for both feet at the end where they were at the start. The test beside the file asks for the beat of each footfall and of each snap. How far the hips go is not asked.

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.musicHeadBob

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The nod and the shoulders are moves of `Groove.over`, a tapping finger is one more of them, and a tapping foot is a `Foot.plant` that turns about its heel.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The degrees of the foot and of the finger, the tempo and the bars are the author's, and the exported routine `BOB` can be replaced. No amount is worked out here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dance-head-bob` asks for the degrees of the head on the first beat and for feet that stay. The test beside the file asks that the toes are down on the beat and that the finger taps four times in a bar. A seated listener has no case.

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.clubGroove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Footfalls come from `Base.footwork`, the pumping hands from `Reach.arm`, and the bounce, the sway and the shoulders from `Groove.over`, on one `Groove.clock`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rows of `CLUB` are exported and an author's routine may replace them; the tempo, the bars and the energy are parameters. The function only repeats the routine over the bars.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `dance-club-stepTap` and `dance-club-weightShift` ask for the beats in order and for a close with both feet where they began. The test beside the file asks that an author's routine is the one danced. The pumping of the arms is not asked.

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.hipHopGroove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A cross step is a `Base.footwork` goal beside the sole, a hit is a `Groove.over` move with a snap, and a wave is a row of `Pose.add`, each joint a quarter of a beat after the one before.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds of a hit, the degrees and the steps lie in the exported table `HIP_HOP` and can be replaced by an author's routine. The function counts parts of a beat and nothing else.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dance-hip-hop-crossWave` asks for the right foot ahead of the left one on the first beat, and both hip-hop cases ask for feet back in place at the end. The test beside the file asks for the side the step crosses to and for the order of the wave. That a hit stops on its beat is not asked.

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.popChoreo

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Stops of the arms and the head are `Groove.over` moves with a snap, raised fingers and hearts are `Reach.arm` places with a `Hand.emblem`, and the face is a `FaceAct.express`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every place and angle is a row of the exported table `POP`, which an author's routine replaces; the tempo, the bars and the energy are parameters. The function repeats and places the rows.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dance-pop-disco` asks for the right index finger above its shoulder on one and across the body on two; `dance-pop-robot` and `dance-pop-popChorus` ask for the beats and for a closed loop. The test beside the file asks for the four instants of the finger. The finger hearts are not asked.

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.celebratoryDance

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` states the feet, the flights of the hops, the pivot and the postures between them; `Hand.sequence` closes or opens the hands and `FaceAct.express` smiles, all on a `Groove.clock`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pivot, the hands, the tempo and the bars are parameters and the shapes are the exported `CELEBRATION`. The template counts parts of a bar and whole turns. The height of a hop is left to the compiler, which has it from the length of the flight.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dance-celebration` asks for both feet off the floor in each hop, for a palm above the crown and for a standing end. The test beside the file asks that no contact is open in a flight, that only the pivot foot turns and that two bars make two whole turns. The rate of the turn is not asked.

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.jazzCharleston

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` holds the kicks as gaps between two pivots on the ball of a foot, with the shapes ahead, behind and home as its keys; `Groove.over` adds the nod and the shoulders.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The shapes are the exported `CHARLESTON`, and the tempo, the bars and the energy are parameters. The template adds up the beats of the bars. The swivel of a foot is read from the hip's turn by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dance-charleston` asks for the right foot ahead on one, the left one behind on three and the left palm ahead of the right one with the kick. The test beside the file asks from when to when each foot is up. The swivel of the feet is not asked.

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.balletFundamentals

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` puts the feet into the position, holds or pivots the supporting one and passes the figure's shapes, and `Look.at` holds the head on its spot at both ends of each turn.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The position, the depth, the turns, the height of the leg, the clearance of a foot on its way into the position, the spot and the seconds are parameters, and `POSITIONS` and `BALLET` are exported tables of authored feet and shapes. The template takes shares of the given seconds and quarters of a whole turn. A spot of its own lies five metres ahead at eye height.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `dance-ballet-plie`, `dance-ballet-releve`, `dance-ballet-pirouette` and `dance-ballet-arabesque` ask for the bend of a knee, for the arms over the head, for a head on its spot four times in two turns and for a foot behind over a still one. The test beside the file asks for the pivot, the looks and the order of a phrase. That the knees stay over the toes is not asked.

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.waltz

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each dancer has a `Base.footwork` of their own around one place on the floor. `Meeting.link` states the hands, `Foot.plant` lifts the heels, `Groove.over` bends the knees on one, `Look.at` holds the follower's eyes on the leader at both ends of a turn and `Clearance.keep` keeps the soles and the shins off the partner. Someone alone holds the arms by `Reach.arm`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The figures are the exported table `WALTZ` and the way they are danced is `STYLES.waltz`, which an author's own replace; the place, the tempo, the bars, the gap and the seconds are parameters. The function adds up beats, nests each figure's frame in the one before it and leaves out a step to where the foot already is. Distances are shares of the leader's foot and of each dancer's own hips and foot.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dance-waltz` asks for the first step ahead, for the foot back after the box, for the two palms together from the first beat to the last and for the leader's palm above the follower's crown in the turn; `dance-waltz-alone` asks for a standing end. The test beside the file asks for mirrored feet at the same instants, for the heel that lands first, for the rise and for the turn. That the bodies stay clear of each other is not asked, and neither case has been played.

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.salsa

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each dancer has a `Base.footwork` of their own around one place on the floor, `Groove.over` crosses and turns the hips, `Meeting.link` states the hands, and `Look.at` and `Clearance.keep` serve as in the waltz.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The figures are the exported table `SALSA` and the way they are danced is `STYLES.salsa`, which an author's own replace; the place, the tempo, the bars, the energy of the hips, the gap and the seconds are parameters. The function places the rows as the waltz does.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dance-salsa` asks for the two palms together and for the dancers to have changed ends after a crossbody lead. The test beside the file asks for the rests on four and eight, for the half turn of the couple, for whole figures only and for a leader alone. The path of the hips is not asked, and the case has not been played.

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.slowDanceSway

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both have a `Base.footwork` around one place on the floor and a `Groove.over` sway to the same side of the room. `Meeting.link` lays the hands and forearms on the partner, `Base.nestle` brings the second one's breastbone to the first one's, `Trunk.head` lays the cheek and `Clearance.keep` keeps the soles and the shins off the partner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hold, the turn, the two gaps, the tempo, the bars and the seconds are parameters, the touches are rows of a table, and the size of the steps, the sway and the place of joined hands are the exported `SLOW_DANCE`, which an author's own replaces. The function divides the turn into equal steps. Where the joined hands are is stated in shares of the second one's body, and how the second one makes up for a difference in height is left to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `dance-slow-sway` asks for a palm that stays on the small of the partner's back and for a quarter turn; `dance-slow-cheek` asks for joined palms, for touching cheeks and for feet that stay. The test beside the file asks for equal steps, for the side of the sway and for who comes close. That chests and faces do not enter each other is not asked, and neither case has been played.
