# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.partyGroove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Groove.clock` names the beats, `Base.footwork` lands the feet on them, `Groove.over` moves hips, knees, spine, shoulders and head, and `Reach.arm` with `Hand.emblem` brings the hands into the air, to the waist and up for a snap.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tempo, the bars, the meter and the energy are parameters, and a whole routine of the author's can stand in for the rows of the exported table `PARTY`. A step is stated in shoulder half-widths, a sway in hip half-widths and a hand in forearms from the shoulder or the hip. The function repeats every row for each repetition and counts quarters of a beat. Where the music stops inside a repetition, the parameter `ending` says whether the dance finishes it, closes on the last whole step or is cut there. Without it no row is left out in silence: the dance is refused under a name that lists the three.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`dance-party-step` asks for one landing on every beat and none between two, for the left foot out on one and home on four, and for the left palm over its shoulder on one and three and the right one on two and four. `dance-party-snap` asks for the hands up on two and four and for hips that turn back to the other side on every beat. Both ask for feet that end where they began. `dance-party-short-music` asks for a refusal of three beats for a routine of four that names the endings. `dance-party-stopped-finish`, `-close` and `-cut` play the same three beats with each ending: they ask for the fourth step, for feet that are closed at the end, and for a foot that is still out. The tests beside the file ask for the beat of each footfall and snap, for the height each arm goes to and for an author's own routine.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.musicHeadBob

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The nod and the shoulders are moves of `Groove.over`. A tapping foot is a `Foot.plant` that turns about its heel, and a tapping finger a `Pose.add` for each beat.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The degrees of the foot and of the finger, the tempo and the bars are the author's, and the exported routine `BOB` can be replaced. Both taps go up a quarter of a beat ahead of the beat and are back where they lay on it, so neither goes into what it taps on.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`dance-head-bob` asks for the degrees of the head on the first beat, for toes that come up eight times in two bars and are down on a beat, and for a heel and feet that stay. `dance-head-bob-seated` asks a listener on a chair for the nod, for the finger up before a beat and back on it, and for a seated end. The test beside the file asks for the instants of both taps.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.clubGroove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Footfalls come from `Base.footwork`, the pumping hands from `Reach.arm`, and the bounce, the sway, the shoulders and the nod from `Groove.over`, on one `Groove.clock`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rows of `CLUB` are exported and an author's routine may replace them; the tempo, the bars and the energy are parameters. Steps, sways and hands are shares of the dancer's shoulders, hips and forearms. The function repeats the routine over the bars and drops nothing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`dance-club-stepTap` and `dance-club-weightShift` ask for the left palm over the right one on one and three and under it on two and four, and for a close with both feet where they began. The first asks for a landing on every beat and none between, the second for hips that turn back on every beat. The test beside the file asks that an author's routine is the one danced.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.hipHopGroove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A cross step is a `Base.footwork` goal beside the sole, a hit is a `Groove.over` move with a snap, and a wave is a row of `Pose.add`, each joint a quarter of a beat after the one before.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds of a hit, the degrees and the steps lie in the exported table `HIP_HOP` and can be replaced by an author's routine. The degrees are added to the joints a hit or a wave is about. The function counts parts of a beat and nothing else.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`dance-hip-hop-crossWave` asks for a landing on every beat, for the right foot before and past the left one on one, for a chest that is there a quarter of a beat after two and stays until before three, and for a wave that has the upper arm at its fullest while the hand is still at rest and the hand two quarters later. `dance-hip-hop-isolation` asks for a chest that stops one way on two and the other way on three. Both ask for feet back in place. The test beside the file asks for the side the step crosses to and for the order of the wave.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.popChoreo

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Stops of the arms and the head are `Groove.over` moves with a snap, raised fingers and hearts are `Reach.arm` places with a `Hand.emblem`, and the face is a `FaceAct.express`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every place and angle is a row of the exported table `POP`, which an author's routine replaces; the tempo, the bars and the energy are parameters. The stopped joints of the robot are what that dance shows. Sways and hands are shares of the dancer's body. The function repeats and places the rows.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`dance-pop-robot` asks for the left arm that stops on one, the right one on two and the head that has turned to the other side, all still there before the next beat. `dance-pop-disco` asks for the right index finger above its shoulder on one and three and across the body on two, over hips that turn back on every beat. `dance-pop-popChorus` asks for a thumb and an index tip together before the breast on both hands, and for a raised index finger beside the cheek. All ask for a closed loop. The test beside the file asks for the four instants of the finger.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.celebratoryDance

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` states the feet, the flights of the hops, the pivot and the postures between them; `Hand.sequence` closes or opens the hands and `FaceAct.express` shows the face, all on a `Groove.clock`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pivot, the hands, the face, the tempo and the bars are parameters, and the shapes are the exported `CELEBRATION`, which an author's own replace. The template counts parts of a bar and whole turns. The height of a hop is left to the compiler, which has it from the length of the flight. The hip of a leg that bears in `CELEBRATION` is worked out from its knee and ankle by `internal/dance/bearingLeg.ts`. That rule holds for every body, yet the compiler should find the angle from the contact of the foot. It waits for joints that a posture leaves out to follow their contacts, and is tagged there.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`dance-celebration-left` and `dance-celebration-right` ask for both feet off the floor in each hop, for a palm above the crown, for a body that faces its side, its back and the front again at the instants of each turn, for one that keeps facing the front from the last turn to the end, and for a standing end. The tests beside the file ask that the turn goes one way from the first bar to the end on either foot, that no contact is open in a flight, that only the pivot foot turns and that the author's face is worn.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.jazzCharleston

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` holds the kicks as gaps between two pivots on the ball of a foot, with the shapes ahead, behind and home as its keys; `Groove.over` adds the nod and the shoulders, and `FaceAct.express` the face.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The shapes are the exported `CHARLESTON`, the nod and the shoulders `CHARLESTON_OVER` and the face `GRIN`; an author's own replace each of them. The tempo, the bars and the energy are parameters. The template adds up the beats of the bars. The swivel of a foot is read from the hip's turn by the compiler. The hip of a leg that bears in `CHARLESTON` is worked out from its knee and ankle by `internal/dance/bearingLeg.ts`, which waits for joints that a posture leaves out to follow their contacts and is tagged there.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`dance-charleston` asks for the right foot ahead on one, the left one behind on three, the left palm ahead of the right one with the kick, for the toes of the standing foot out under a kick and in between two over a ball that stays, and for a standing end. The tests beside the file ask from when to when each foot is up and that the moves and the face are the author's.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.balletFundamentals

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` puts the feet into the position, holds or pivots the supporting one and passes the figure's shapes, and `Look.at` holds the head on its spot at both ends of each turn.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The position, the turnout, the depth, the turns, the height of the leg and the part of it the hip opens, the shapes, the clearance of a foot on its way into the position, the spot and the seconds are parameters. `POSITIONS` says where the heels stand in shares of the dancer's foot, and the foot turns out about its heel, so a position holds for every turnout of its range. The ball lies ahead of the heel by the cited share of the foot. A spot of its own lies five metres ahead at eye height.

Two things are worked out here that the compiler should find. The hip of a leg that bears comes from its knee, ankle and turnout by `internal/dance/bearingLeg.ts`. The pelvis tips by what the hip does not open of an arabesque. Both are tagged, and so is the place of a heel against another foot. They wait for joints that follow their contacts, for a goal on the direction of a limb that several joints share, and for a contact on a part that the same action places.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`dance-ballet-plie` asks for the bend of a knee, for heels together and toes turned out all through it, for knees out over the feet and for feet that stay; `dance-ballet-grand-plie` for a crown that goes down by a quarter of a metre and is back. `dance-ballet-releve` asks for heels over the balls and arms over the head. `dance-ballet-pirouette` asks for a head on its spot four times in two turns, for the side the body turns to and for a drawn up foot, and `dance-ballet-pirouette-left` for the turn the other way. `dance-ballet-arabesque` asks for a leg up behind within five degrees of the height asked, over a straight leg and a foot that stays, with the crown above the hips. The tests beside the file ask for the pivot, the looks, the share of the hip and the pelvis, heels that keep their place at another turnout and the order of a phrase.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.waltz

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each dancer has a `Base.footwork` of their own around one place on the floor. `Meeting.link` states the hands, `Foot.plant` lifts the heels, `Groove.over` bends the knees on one, `Look.at` holds the follower's eyes on the leader at both ends of a turn and `Clearance.keep` keeps the soles and the shins off the partner. Someone alone holds the arms by `Reach.arm`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The figures are the exported table `WALTZ` and the way they are danced is `STYLES.waltz`, which an author's own replace; the place, the tempo, the bars, the gap and the seconds are parameters. The function adds up beats and nests each figure's frame in the one before it. It states every step, in place too. Where the music stops inside a figure, the parameter `ending` says whether the two finish it, close on the last whole step and hold, or are cut there; without it the dance is refused under a name that lists the three. After the last figure one foot is told to close to the other, and the compiler leaves it where it already stands to half a centimetre. The heels go through the rows of the style. Distances are shares of the leader's foot and of each dancer's own hips and foot.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`dance-waltz` asks both dancers for a landing on every beat and none between, for the first step ahead, for the foot back after the box, for a heel and a crown up on three, for the two palms together from the first beat to the last, for breasts and faces that do not pass through each other in the box, for the leader's palm above the follower's crown in the turn and for a follower who faces away halfway through it. `dance-waltz-short-follower` asks for the hold and the landings with a partner of another size. `dance-waltz-alone` asks for a landing on every beat, for the heading after each bar of a left turn and for a standing end. The tests beside the file ask for mirrored feet at the same instants, for the heel that lands first, for the rows of the heels and for the turn.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.salsa

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each dancer has a `Base.footwork` of their own around one place on the floor, `Groove.over` crosses and turns the hips, `Meeting.link` states the hands, and `Look.at` and `Clearance.keep` serve as in the waltz.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The figures are the exported table `SALSA` and the way they are danced is `STYLES.salsa`, which an author's own replace; the place, the tempo, the bars, the energy of the hips, the gap and the seconds are parameters. A step back after a quarter of a turn is stated in the frame the couple has turned to. The function places the rows as the waltz does.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`dance-salsa` asks both dancers for a landing on one, two, three, five, six and seven and on no other second, for hips that are over their side on the steps, for the two palms together, for breasts and faces that do not pass through each other and for dancers who have changed ends after a crossbody lead. `dance-salsa-short-music` asks for a refusal of three bars for figures of two that names the endings. `dance-salsa-stopped-finish`, `-close` and `-cut` play the three bars with each ending and ask both dancers for the steps that then land and no other, and for the hold to the end of the music. The tests beside the file ask for the steps in place, for feet that take turns, for the rests, for the frame of a step back, for the half turn of the couple and for a leader alone.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanDance.ts#AutoMovieMotionHumanDance.slowDanceSway

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both have a `Base.footwork` around one place on the floor and a `Groove.over` sway to the same side of the room. `Meeting.link` lays the hands and forearms on the partner, `Base.nestle` brings the second one's breastbone to the first one's, `Trunk.head` lays the cheek and `Clearance.keep` keeps the soles and the shins off the partner.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hold, the cheek, the turn, the two gaps, the tempo, the bars and the seconds are parameters, the touches are rows of the exported `SLOW_DANCE_HOLDS` or an author's own, and the size of the steps, the sway and the place of joined hands are the exported `SLOW_DANCE`, which an author's own replaces. The function divides the turn into equal steps, and states none where no turn is asked. Where the joined hands are is stated in shares of the second one's body, and how the second one makes up for a difference in height is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`dance-slow-sway` asks for a palm that stays on the small of the partner's back, for a landing on one and three of every bar and none between, for a quarter turn and for breastbones that stay close and apart. `dance-slow-cheek` and `dance-slow-left-cheek` ask for joined palms, for the right or the left cheeks touching and for feet that stay. The tests beside the file ask for equal steps, for the side of the sway, for who comes close and for an author's own cheek and touches.

- satisfied: true
