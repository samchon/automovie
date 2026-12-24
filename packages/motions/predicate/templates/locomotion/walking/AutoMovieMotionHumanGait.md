# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.tiptoe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One travel from `Step.prepareWalk` carries the raised heels as a number of its gait. A carriage from `Carriage.over`, when stated, lies on the same clock with the careful face and the lowered look.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The heel elevation is a required parameter and reaches the gait unchanged. How far the hips rise over a raised heel and how the forefoot rolls are solved by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-tiptoe` asks for both heels 0.25 breadths of the hand or more off the floor through the carriage, a foot always down, the speed of `Pace.SLOW` and widened eyes. `gait-tiptoe` walks without a carriage and asks that a foot stays down. Both ask for the hips over the stated point at `arrive` and a standing end. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.stroll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A slow travel is joined by a carriage whose swings turn the neck and the head to one side and then the other. The ways to keep the hands come from `Carriage.HANDS` and are contacts of the same carriage.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pace is the constant `Pace.SLOW` the name stands for. Stride and arm swing are required, and the look about is one alternating repeat the compiler spreads over the way.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `walking-style-stroll` and `gait-stroll` ask for the speed of `Pace.SLOW` in the middle of the way, which a normal walk passes, and for a foot always down. The first asks as well for a head turned left and then right by the declared degrees. Five `walking-style-stroll-*` cases ask for the hands in the pockets, behind the back, clasped, crossed and on the hips from `carried` to `carriedEnd`. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.hurry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The travel takes `Pace.FAST`, which still is a walk, with the lean and the bent arms of its gait. The strained face and the neck are the carriage's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Stride and arm swing are the author's. No arrival time is asked for and none is worked out: the action lasts as long as the compiler's steps take.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `walking-style-hurry` and `gait-hurry` ask for the speed of `Pace.FAST`, which a normal walk does not reach, with a foot always down. The first asks as well for both elbows bent about the declared middle by no more than they swing, and for the declared face. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.trudge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A slow travel with low swinging feet carries a round back, a hanging head and sagging shoulders, which the carriage adds as angles over the walk.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Foot lift, toe clearance and the share of a stride a foot swings are numbers of the preset `TRUDGE` that a caller replaces. The function itself sets only the pace of its name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-trudge` asks for the speed of `Pace.SLOW`, a foot always down, the stated bend of the chest and the head within half a degree, and soles of both feet that never rise past 0.55 breadths of the hand. `gait-trudge` asks the same speed of other numbers without a carriage. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.swagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The walk at `Pace.NORMAL` swings wide arms held away from the ribs, while the carriage opens the chest, draws the shoulders back and lifts the chin.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Elbow and swing are required and passed on. The smile is one-sided because the recipe says so, and no roll of the trunk is made up for the stance.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-swagger` asks for the speed of `Pace.NORMAL`, both palms outside the hips throughout, a chest and a head that bend back by the declared degrees and the declared face with its raised right corner of the mouth. `gait-swagger` asks the same speed of other numbers. A roll of the hips and the shoulders is not promised by the function and is not asked. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.timidWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Small, narrow steps are one travel. Two moments of the carriage dart a gaze aside, at places half ahead of the walker and half beside them, and its angles round the chest and draw the shoulders up and in.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places looked at are stated about the walker's own hips at the height of their eyes, so eyes, neck and head are turned by the compiler. Each glance has four authored seconds of its own, cut out of the walk's length by the compiler. A walk too short for both glances is refused and not squeezed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-timid` asks for the speed of `Pace.SLOW`, both glances in their order, eyes within 5 degrees of the bearing half left in the first and half right in the second while each is held, a chest bent by the declared degrees and the declared worried face. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.sneak

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A travel on raised heels with lowered hips goes along or sideways, and the carriage holds both hands before the body or beside a wall. The preset names which of the two ways it is.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both the heels and the depth of the hips are required by the type. The places of the hands are shares of shoulder and forearm the compiler reads from the body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-sneak-crouched` asks for both heels clear of the floor, the speed of `Pace.SLOW`, hips 0.7 breadths of the hand or more lower and both palms ahead of the chest. `walking-style-sneak-along-wall` goes sideways at that speed and asks for a chest that keeps its heading and palms outside the hips. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.powerWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One travel states a fast pace, long steps, a lean and arms bent near a right angle. The carriage adds only the face to it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Nothing decides here between walking and running: the pace names no duty below a half, and the compiler refuses a walk the legs cannot make.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-power-walk` asks for the speed of `Pace.FAST` with a foot on the floor at every second of two steps, both elbows bent about the declared middle by no more than they swing through those steps, the arrival and a standing end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.panickedRun

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same travel primitive runs, its steps scattered by a number of the gait. A look over the left shoulder is a moment of the carriage: a gaze at a place behind the runner, for which the trunk turns too.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The type takes a run's pace alone. The place looked at is stated about the runner's hips, and the turn is shared among trunk, neck, head and eyes by the compiler. Uneven steps are a stated deviation the compiler draws from the performer's seed, so authoring draws none.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-panicked-run` asks for both feet off the floor before two landings, the speed of `Pace.RUN`, eyes within 5 degrees of the place behind the left shoulder while the look back is held, the declared terror in it and the arrival. The test beside the file asks for step lengths that differ more than in a stroll. Broken: the compiler refuses `gait.scatter`, so the steps of `PANIC` do not differ as stated. Repair: play the scatter in the compiler's steps, then run both.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.angryMarch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A fast leaning travel swings two fists, which are digit keys of the carriage on arms that stay free. The scowl and the lowered head belong to the carriage.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A fist is a named hand shape. No arm goal is stated for a swinging hand, so the walk's own arm swing is what moves it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-angry-march` asks for the speed of `Pace.FAST`, lowered brows and both middle fingertips within 0.55 breadths of the hand of their palms throughout the carriage. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.formalParadeMarch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A travel with a called step and straight arms swung to the waist is walked in an erect carriage with a stern face. A drum is the `cadence` of the same travel.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The type requires a called step. The author states the swing of the shoulder, a straight elbow and no variation from step to step.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-parade-march` asks for the speed of `Pace.NORMAL`, both elbows straight within half a degree through two steps, palms 3.1 lengths of the hand or more apart at each of three landings, the arrival and a standing end. The test beside the file asks for equal times of all steps between the first and the last. The clock of a `cadence` is asked for in the suites of the travel it is passed to. A leg thrown up straight is not promised by the function and is not asked. Broken: the compiler leaves an elbow that the gait states as 0 at the bend of the stance, so the arms do not swing straight. Repair: lay a stated 0 in the compiler's gait like any other angle, then run the case and the test.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.exhaustedStumble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Dragging, scattered steps are the travel's, and the back that gives way is the carriage's. The stumble is a moment that pitches the trunk ahead and throws the arms up.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pitch lasts its four authored seconds. No fall and no catching step is worked out: the feet keep to the travel's plan.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-exhausted` asks for a foot always down, soles of both feet within 0.65 breadths of the hand of the floor, the stages of the stumble in order, a spine that bends by the declared degrees in it, the declared panting face and a chest as round as declared. The test beside the file asks for steps less even than a stroll's. Broken: the compiler refuses `gait.drift` and `gait.scatter`, so the walker of `EXHAUSTED` neither wanders nor steps unevenly as stated. Repair: play both in the compiler's steps, then run the case and the test.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.intoxicatedStagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A travel that drifts about its route with scattered steps is joined by a trunk that sways from side to side in two repeated swings and a slack face.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The breadth of the weave and its period are required numbers. Where the walker is at any second is drawn by the compiler from the performer's seed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks for landings 5 cm or more farther from the route than a stroll's, and another for less even steps. The case `walking-style-intoxicated` asks for a foot always down, a trunk that sways the declared degrees to each side, the declared bleary face and elbows held out from the body by the declared degrees. Broken: the compiler refuses `gait.drift` and `gait.scatter`, which make the stagger. Repair: play both in the compiler's steps, then run the case and the tests.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.limp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One travel states the injured side, the share of its stance and, when asked, a stiff knee and a lurch. The gait takes neither the spared nor the stiff leg a second time. A guarding hand is one more hand of the carriage, and the wince is a moment of it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function hands the injured side to each member that needs one. The other leg keeps the author's `list`, or zero when none is stated. The hands of the author's carriage stay beside the guarding one. The share and the degrees are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The tests beside the file ask, for each side, that every stance on the injured foot is shorter than every one on the sound foot, and that with a hurt hip the trunk leans over the injured leg in the middle of its stance by at least half of `lurchDegrees` more than over the sound one. Eight `walking-style-limp-*` cases play four injuries on both sides and ask for the speed of `Pace.SLOW`, the declared face of the wince, a knee that stays straight and a palm on the hip or the ribs. Broken: the compiler refuses `gait.list`, so the lurch does not play, and it passes over `gait.stiff`, so a hurt knee folds like the sound one. Repair: play the lean and the stiff knee in the compiler's gait, then run the cases and the tests.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.lumbarSupportWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A short, wide travel with turned-out toes and a waddle is walked under a hollow back. Each supporting hand is a palm contact on the kidney of its own side, added to the hands the author gives the carriage.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The listed sides become hands by name alone, beside those of the author's carriage. Toes, waddle and hollow are the numbers of `LUMBAR`, and the reach to the back is solved by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Three `walking-style-lumbar-*` cases play both hands, the left one and none. Each asks for the speed of `Pace.SLOW`, a spine bent back by the declared degrees and every listed palm on its kidney from `carried` to `carriedEnd`, for the ball of each foot outward of its heel at two landings, and for a trunk that leans over one leg and then over the other. Broken: the compiler refuses `gait.toeOut` and `gait.list`, so neither the turned-out toes nor the waddle play and all three cases fail. Repair: play both in the compiler's gait and run the cases.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.elderlyWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Short low steps, a slow turn and lowered hips are the travel's. The carriage rounds the back and holds a gaze ahead of the walker over it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The gaze is a place stated about the walker's hips, five metres ahead at the height of their eyes. How far neck, head and eyes lift against the round back is the compiler's. No age is turned into a gait.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `walking-style-elderly` and `walking-style-elderly-shuffle` ask for the speed of `Pace.SLOW`, a chest bent forward by the declared degrees and eyes within 5 degrees of straight ahead throughout the carriage. The shuffle asks as well for soles of both feet that stay within 0.44 breadths of the hand of the floor. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.joyfulSkip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The skip is `Step.locomote` in its own mode over a path, and the bouncing walk is the common travel with high rising hips. Both take the same carriage and its broad smile.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A skip lasts the author's seconds, which are also the length of the carriage. The order of steps and hops is named by the mode and not laid out here.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test beside the file asks a skip to land twice on one foot and then twice on the other. The case `walking-style-joyful-skip` asks for the stated seconds, the point reached and the declared grin. `walking-style-joyful-bounce` asks for the speed of `Pace.NORMAL` with a foot always down, hips that rise and fall as far as the style declares once in each of two steps, the declared smile, a chest opened by the declared degrees and the arrival. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.runwayStrut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A travel of long steps with no width between the feet is walked in a carriage with drawn-back shoulders. A look at the lens is the `gaze` of that carriage.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line is the route itself, on which a step width of zero puts both feet. Where each foot passes the other is the compiler's to clear.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-runway` asks for the speed of `Pace.NORMAL` and, at two successive landings, for heels less than 0.55 breadths of the hand apart across the route. It asks for the declared face with its raised corner of the mouth, the arrival and a standing end as well. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.cautiousRetreatWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The travel goes one way and faces another, toward the threat, while two open hands of the carriage stay raised between them and its gaze stays on what is watched.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

What is faced, what is watched and the heading on arrival are required, so no direction is derived from the route. Backward steps and the turn of eyes and head follow in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-retreat` backs 2.5 m away at the speed of `Pace.SLOW`. It asks for both eyes on the watched point within 5 degrees, a chest that faces the threat over its declared bow and both palms 1.15 breadths of the hand or more ahead of it throughout the carriage, and for the arrival. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.paceNervously

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each length of the floor is one styled walk that turns round at its end, so a pacing is a list of plays. What the hands do on a length is that length's carriage.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two ends are taken in turn by the place in the list. Each end carries its own heading for the turn, stated by the author. The look at the watch is a gaze at the walker's own wrist.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-pacing-nervous` plays four lengths. It asks for a wrist raised before the chest with both eyes on it, joined hands, a finger on the cheek and, in the sigh, a chest that opens and shoulders that rise by the declared degrees, in that order, and for the right end of the floor after each length. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.paceInThought

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Slow styled walks alternate between the ends, and `Everyday.stand` gives the pause after each. The hands lie behind the back on one length and at the chin on the next.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A pause is a separate play of the author's seconds, left out when none is stated. No length of it is taken off the walk.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-pacing-thoughtful` asks for the hand on the lower back on the way out, a stand of the stated pause, a finger on the chin on the way back and both ends reached. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.jog

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One travel at `Pace.JOG` under the interruption rule every gait shares: any action may take over from it at any instant.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pace is a constant with a duty below a half. Its flight and its step length are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gait-jog` runs 10 m and asks for both feet off the floor before two landings, which no walk has, the speed of `Pace.JOG` in the middle of the way, the hips over the stated point and a standing end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.sprint

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A run at full effort is the same single travel with `Pace.SPRINT` in place of a lower pace.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only the constant is added to the author's route. Speeding up, slowing down and the last steps are planned by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gait-sprint` asks a run of 10 m for a flight before two landings and, in the middle of the way, for more speed than the case of `Pace.RUN` allows. It stops over its point and ends standing. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.run

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A travel at the author's own running pace passes the intermediate points of the route and publishes the travel's instants.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Pace and route go through unchanged, and the clock is the travel's own `operation` length.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three cases `gait-run-jog`, `gait-run-run` and `gait-run-sprint` play one route at three paces. Each asks for a flight, its arrival and a standing end, and for a speed in the middle of the way that the other two do not have. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.approach

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One travel to a person, a prop or a point with a gap is declared by `Step.approach`. The template gives it its clock and the rules by which another action may take over.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The gap is the author's distance and the target a live one. The stopping point is found by the compiler from the placed person.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gait-approach` asks for one metre between the two chests at the arrival, within the film's tolerance of a site. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.follow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An approach from behind that matches the person's pace is the whole action. The side and the matching are what the name adds.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The distance is the author's, or the named constant `Proxemics.SOCIAL` when none is stated. The person's motion is read by the compiler and not here.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `gait-follow-walker` and `gait-follow-walker-close` follow a person who walks 5 m. They ask that both go at the speed of `Pace.SLOW` in the middle of that walk, that their chests stay within a quarter of the gap, and that the walker ends the social distance or the stated metre behind the person. `gait-follow` asks for the social distance behind the back of a person who stands. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.escort

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The walker comes to the person's side by one approach and keeps to their pace.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side is the person's own, named and not turned into a point; it is the left when the author states none. The distance is the author's, or `Proxemics.PERSONAL`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `gait-escort-walker` and `gait-escort-walker-right` go beside a person who walks 5 m, on their left at the personal distance and on their right at 0.8 m. They ask for the same speed of both in the middle of that walk, a gap that keeps within a quarter, and the stated side and distance at the end. `gait-escort` asks for the left of a person who stands and faces the other way. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.confront

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An approach to the person's front that stops close before them, with no pace to match.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The distance is the author's, or `Proxemics.FACE_TO_FACE` when none is stated, and the front is a named side of the person.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `gait-confront` and `gait-confront-farther` ask for the face-to-face distance and for a stated metre between the chests, and for a walker before the person's front. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.walk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One travel from `Step.prepareWalk` with whatever route, heading and manner the author states, under the interruption rules every gait here shares.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Left-out members stay left out, so the compiler takes the body's own preferred walk. The arrival's heading is the author's or the path's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `gait-walk-slow`, `gait-walk-normal` and `gait-walk-fast` ask three paces for their own speed in the middle of the way, a foot always down and the arrival. `gait-walk-path` asks a bent route to go through its bend, which the straight way does not, and to end at the stated heading. The test beside the file asks that the route, the heading and the clock of the travel are the author's. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
