# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.tiptoe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One travel from `Step.prepareWalk` carries the raised heels as a number of its gait. A carriage from `Carriage.over`, when stated, lies on the same clock with the careful face and the lowered look.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The heel elevation is a required parameter and reaches the gait unchanged. How far the hips rise over a raised heel and how the forefoot rolls are solved by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-tiptoe` asks for a heel that stays 2 cm or more off the floor through the carriage and widened eyes. `gait-tiptoe` walks without a carriage. Both ask for the hips over the stated point at `arrive` and a standing end.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.stroll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A slow travel is joined by a carriage whose swings turn the neck and the head to one side and then the other. The ways to keep the hands come from `Carriage.HANDS` and are contacts of the same carriage.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pace is the constant `Pace.SLOW` the name stands for. Stride and arm swing are required, and the look about is one alternating repeat the compiler spreads over the way.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-stroll` asks for a head turned left in the first half and right in the second. Five `walking-style-stroll-*` cases ask for the hands in the pockets, behind the back, clasped, crossed and on the hips from `carried` to `carriedEnd`.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.hurry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The travel takes `Pace.FAST`, which still is a walk, with the lean and the bent arms of its gait. The strained face and the neck are the carriage's.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Stride and arm swing are the author's. No arrival time is asked for and none is worked out: the action lasts as long as the compiler's steps take.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-hurry` asks for both elbows bent 35 degrees or more throughout and pressed lips. `gait-hurry` asks the bare walk for its arrival.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.trudge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A slow travel with low swinging feet carries a round back, a hanging head and sagging shoulders, which the carriage adds as angles over the walk.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Foot lift, toe clearance and the share of a stride a foot swings are numbers of the preset `TRUDGE` that a caller replaces. The function itself sets only the pace of its name.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-trudge` asks for half or more of the stated bend in the chest and the head and a sole that never rises past 5 cm. `gait-trudge` plays other numbers without a carriage.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.swagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The walk at `Pace.NORMAL` swings wide arms held away from the ribs, while the carriage opens the chest, draws the shoulders back and lifts the chin.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Elbow and swing are required and passed on. The smile is one-sided because the recipe says so, and no roll of the trunk is made up for the stance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-swagger` asks for a chest and a head that bend back and a raised right corner of the mouth. `gait-swagger` asks for the arrival with other carriage numbers.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.timidWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Small, narrow steps are one travel. Two moments of the carriage dart the head aside, and its angles round the chest and draw the shoulders up and in.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each glance has four authored seconds of its own, cut out of the walk's length by the compiler. A walk too short for both glances is refused and not squeezed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-timid` asks for both glances in their order, a head that turns to the left in the first and to the right in the second, a bent chest and raised inner brows.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.sneak

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A travel on raised heels with lowered hips goes along or sideways, and the carriage holds both hands before the body or beside a wall. The preset names which of the two ways it is.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both the heels and the depth of the hips are required by the type. The places of the hands are shares of shoulder and forearm the compiler reads from the body.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-sneak-crouched` asks for clear heels, hips 6 cm or more lower and both palms ahead of the chest. `walking-style-sneak-along-wall` goes sideways and asks for a chest that keeps its heading and palms outside the hips.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.powerWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One travel states a fast pace, long steps, a lean and arms bent near a right angle. The carriage adds only the face to it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Nothing decides here between walking and running: the pace names no duty below a half, and the compiler refuses a walk the legs cannot make.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-power-walk` asks for both elbows bent 65 degrees or more from `carried` to `carriedEnd`, the arrival and a standing end.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.panickedRun

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same travel primitive runs, its steps scattered by a number of the gait. A look over the shoulder is a moment of the carriage in chest, neck and head.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The type takes a run's pace alone. Uneven steps are a stated deviation the compiler draws from the performer's seed, so authoring draws none.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-panicked-run` asks for the head turned 17 degrees or more to the left in the look back, wide eyes in it and the arrival. The gait suite asks for step lengths that differ more than in a stroll.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.angryMarch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A fast leaning travel swings two fists, which are digit keys of the carriage on arms that stay free. The scowl and the lowered head belong to the carriage.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A fist is a named hand shape. No arm goal is stated for a swinging hand, so the walk's own arm swing is what moves it.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-angry-march` asks for lowered brows and for both middle fingertips within 5 cm of their palms throughout the carriage.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.formalParadeMarch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A travel with a called step and straight arms swung to the waist is walked in an erect carriage with a stern face. A drum is the `cadence` of the same travel.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The type requires a called step. The author states the swing of the shoulder, a straight elbow and no variation from step to step.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-parade-march` asks for both elbows within 15 degrees of straight throughout, the arrival and a standing end. The clock of a `cadence` is asked for in the suites of the travel it is passed to.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.exhaustedStumble

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Dragging, scattered steps are the travel's, and the back that gives way is the carriage's. The stumble is a moment that pitches the trunk ahead and throws the arms up.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pitch lasts its four authored seconds. No fall and no catching step is worked out: the feet keep to the travel's plan.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-exhausted` asks for the stages of the stumble in order, a spine that bends 7 degrees or more in it, an open mouth and a round chest. The gait suite asks for steps less even than a stroll's.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.intoxicatedStagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A travel that drifts about its route with scattered steps is joined by a trunk that sways from side to side in two repeated swings and a slack face.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The breadth of the weave and its period are required numbers. Where the walker is at any second is drawn by the compiler from the performer's seed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The gait suite asks for landings 5 cm or more farther from the route than a stroll's and for less even steps. The case `walking-style-intoxicated` asks for a trunk that sways from one side to the other, drooping lids and elbows held out.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.limp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One travel states the injured side, the share of its stance and, when asked, a stiff knee and a lurch. The gait takes neither the spared nor the stiff leg a second time. A guarding hand is one more hand of the carriage, and the wince is a moment of it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function hands the injured side to each member that needs one. The other leg keeps the author's `list`, or zero when none is stated. The share and the degrees are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The gait suite asks, for each side, that every stance on the injured foot is shorter than every one on the sound foot. Eight `walking-style-limp-*` cases play four injuries on both sides and ask for the wince, a knee that stays straight and a palm on the hip or the ribs.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.lumbarSupportWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A short, wide travel with turned-out toes and a waddle is walked under a hollow back. Each supporting hand is a palm contact on the kidney of its own side, added to the hands the author gives the carriage.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The listed sides become hands by name alone. Toes, waddle and hollow are the numbers of `LUMBAR`, and the reach to the back is solved by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Three `walking-style-lumbar-*` cases play both hands, the left one and none. Each asks for a spine bent back and for every listed palm on its kidney from `carried` to `carriedEnd`.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.elderlyWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Short low steps, a slow turn and lowered hips are the travel's. The carriage rounds the back and lifts the neck and the head against it, so the face looks ahead.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

How much the neck lifts is an authored number beside that of the back, and no line sums the two. No age is turned into a gait.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-elderly` asks for a chest bent forward and a head bent back. `walking-style-elderly-shuffle` asks for the bent chest and a sole that stays within 4 cm of the floor.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.joyfulSkip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The skip is `Step.locomote` in its own mode over a path, and the bouncing walk is the common travel with high rising hips. Both take the same carriage and its broad smile.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A skip lasts the author's seconds, which are also the length of the carriage. The order of steps and hops is named by the mode and not laid out here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The gait suite asks a skip to land twice on one foot and then twice on the other. The case `walking-style-joyful-skip` asks for the stated seconds, the point reached and the smile, and `walking-style-joyful-bounce` for the smile, an open chest and the arrival.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.runwayStrut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A travel of long steps with no width between the feet is walked in a carriage with drawn-back shoulders. A look at the lens is the `gaze` of that carriage.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The line is the route itself, on which a step width of zero puts both feet. Where each foot passes the other is the compiler's to clear.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-runway` asks, at two successive landings, for heels less than 5 cm apart across the route. It asks for the raised corner of the mouth, the arrival and a standing end as well.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.cautiousRetreatWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The travel goes one way and faces another, toward the threat, while two open hands of the carriage stay raised between them.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

What is faced and the heading on arrival are required, so no direction is derived from the route. Backward steps follow from the two in the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-retreat` backs 2.5 m away. It asks for a chest within 25 degrees of the threat and both palms 10 cm or more ahead of it throughout, and for the arrival.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.paceNervously

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each length of the floor is one styled walk that turns round at its end, so a pacing is a list of plays. What the hands do on a length is that length's carriage.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two ends are taken in turn by the place in the list. Each end carries its own heading for the turn, stated by the author.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-pacing-nervous` plays four lengths. It asks for a wrist raised before the chest, joined hands, a finger on the cheek and shoulders raised by the sigh, in that order, and for the right end of the floor after each length.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.paceInThought

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Slow styled walks alternate between the ends, and `Everyday.stand` gives the pause after each. The hands lie behind the back on one length and at the chin on the next.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A pause is a separate play of the author's seconds, left out when none is stated. No length of it is taken off the walk.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `walking-style-pacing-thoughtful` asks for the hand on the lower back on the way out, a stand of the stated pause, a finger on the chin on the way back and both ends reached.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.jog

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One travel at `Pace.JOG` under the interruption rules of a run, which let a jump, a dunk or a slide take over from it at any step.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pace is a constant with a duty below a half. Its flight and its step length are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gait-jog` runs 10 m and asks for the last landing before the arrival, the hips over the stated point and a standing end.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.sprint

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A run at full effort is the same single travel with `Pace.SPRINT` in place of a lower pace.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only the constant is added to the author's route. Speeding up, slowing down and the last steps are planned by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gait-sprint` asks a run of 10 m to stop over its point and end standing.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.run

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A travel at the author's own running pace passes the intermediate points of the route and publishes the travel's instants.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Pace and route go through unchanged, and the clock is the travel's own `operation` length.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three cases `gait-run-jog`, `gait-run-run` and `gait-run-sprint` play one route at three paces and ask each for its arrival and a standing end.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.approach

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One travel to a person, a prop or a point with a gap is declared by `Step.approach`. The template gives it its clock and the rules by which another action may take over.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The gap is the author's distance and the target a live one. The stopping point is found by the compiler from the placed person.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gait-approach` asks for one metre between the two chests at the arrival, within 2 cm.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.follow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An approach from behind that matches the person's pace is the whole action. The side, the distance and the matching are what the name adds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The distance is `Proxemics.SOCIAL`, a named constant. The person's motion is read by the compiler and not here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gait-follow` asks for the social distance between the chests and a walker behind the back of a person who stands.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.escort

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The walker comes to the person's left by one approach and keeps to their pace.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The left is the person's own, named and not turned into a point. The distance is `Proxemics.PERSONAL`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gait-escort` asks for the personal distance and for a walker who ends on the person's left, though the person faces the other way.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.confront

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An approach to the person's front that stops close before them, with no pace to match.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The distance is `Proxemics.FACE_TO_FACE`, and the front is a named side of the person.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `gait-confront` asks for that distance between the chests and a walker before the person's front.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.walk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One travel from `Step.prepareWalk` with whatever route, heading and manner the author states, under the interruption rules every gait here shares.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Left-out members stay left out, so the compiler takes the body's own preferred walk. The arrival's heading is the author's or the path's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `gait-walk-slow`, `gait-walk-normal`, `gait-walk-fast` and `gait-walk-path` ask three paces and a bent route for their arrival. The gait suite asks that the route, the heading and the clock of the travel are the author's.
