# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.turnFastener

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One tool drive of the grip primitive mates the held wrench with the fastener, turns its joint and withdraws. The template adds the phases.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The angle, the clearance and the seconds are the author's and are passed on as they are.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-turn-fastener` asks for the order, the mouth of the wrench on the bolt from `engaged` to `turned`, its grip gone round the bolt by the stated 45 degrees, and the grip all the while. The unit test checks that the act is refused, and the missing prop named, while the wrench or the fastener is not in the scene.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.crankJack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One drive of the grip primitive closes the hand on the handle, swings it about its own hinge and lets go.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The angle and the seconds are the author's, and the way of the hand follows from the hinge of the model.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-crank-jack` asks for the order, the hand on the handle through the turn, the saddle risen by the share of its stroke that the angle gives, and the hand off at the end. The unit test checks that the act is refused without the jack.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.reseatWheel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One custody placement holds the wheel in both hands, goes out to a stage off the hub and mounts it again.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stage off the hub is the author's clearance along the axis of the hub, stated as a place and not worked out. The seconds and the hands are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-reseat-wheel` asks for the order, the wheel off its seat along the axle by the clearance at `removed`, on the seat again at `mounted`, both grips while it is out and both hands off at the end. The unit test checks that the act is refused without the wheel or the hub.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.serviceWheel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The service is a chain of other templates in a fixed order: kneel, take the wrench, loosen every fastener, jack up, take the nuts off, take the wheel, reseat it, put the nuts on, jack down, tighten every fastener and lay the wrench away. It declares no operation of its own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every angle, place, posture and length of time is the author's, as is the order of the fasteners. The wheel and the nuts are taken without a lift, since they hang on their hub and studs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The unit test checks the order of the acts for two fasteners and one nut, and that the chain it is added to stays as it was. Broken: no case plays the service. Repair: a case of a hung wheel, its fasteners and a jack, which asks for each fastener turned both ways and the wheel off and on.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.snip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A custody carry keeps the scissors in the hand, and a held drive of the hand primitive opens and closes them by the thumb.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds are the author's. How far the blades open belongs to the joint of the model.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-snip` checks the order, that the thumb ring goes away and comes back to where it was, that the wrist stays where it is, and the grip all the while.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.pinchChopsticks

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A custody carry keeps the sticks in the hand, and a held drive of the hand primitive closes the upper one by the index finger.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds are the author's. The closed and the open place belong to the joint of the model.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-chopsticks` checks the order, that the site under the index finger moves to the pinch and is back at the end, and that the hand still grips.

Unproven: the cases are written, not run, and that the two tips meet is not judged, since only the lower tip has a site. Repair: a site on the upper tip and a promise that it meets `tips`, then run them.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two custody carries keep the knife and the fork, and the trace primitive leads the blade along the path.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The points of the path, their frame and the seconds are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-cutlery` checks the order, that the blade moves over the cut while the fork stays, and that both hands still hold.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.scoop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One custody move takes the spoon through three keys, and a custody transfer mounts the portion on it. The act states that it may be cut to a hand that goes to the face while the grip is kept.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three poses, the seconds and the family of acts it may go on into are the author's. A hand to the face is that family when none is given, as the parameter says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-scoop` checks the order, that the portion stays where it lies until `scooped` and is in the bowl from then on, that the bowl rises by the stated 80 mm, and that the hand still grips.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.sweep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One shared path of the custody primitive with two hands takes the tool to the far pose and back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses, the frame and the seconds are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-sweep` plays a broom and checks the order, that its face goes 0.3 m over the floor at the same height and is back at the end, and both grips.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.mop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One shared path of the custody primitive with two hands takes the tool to the far pose and back. Both hands reach for the shaft first where the author gives the seconds.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses, the frame and the seconds are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-mop` checks the order, that the pad goes 0.3 m over the floor at the same height and is back at the end, and both grips.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.vacuum

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One path of the custody primitive with one hand takes the cleaner to the far pose and back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses, the frame and the seconds are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-vacuum-stroke` asks for the floor head out by the stated length at `forward` and back at `recovered`, on the floor throughout, with one hand on the handle and the other free.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.cleanFloorAlongPath

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One shared path of the custody primitive takes the tool through all strokes, with one hand or two. The steps are footfalls of the base primitive on the instants of the strokes, and the trunk, head, face and eyes come from their own primitives.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place of each pass, the two poses of the tool in it, the soles and all seconds are the author's. No number of strokes or steps is derived from the length of the way.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `housework-mop-way` and `housework-vacuum-way` check the order of two passes, the way of the head out and back, its height over the floor from the first stroke to the end, the step that goes with each stroke and the foot that then stays, and the grips. The vacuum case also checks the free hand, and the mop case a head that is at least 8 cm ahead of the hips under a lean of 10 degrees. `housework-sweep-way` plays the same way with a broom.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.openJar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A custody carry steadies the jar in one hand, and a reach brings its mouth to the stated place. A custody move takes the lid with the other hand through three keys on that mouth: on it, turned, and clear of it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The turn, the rise in it, the way off, the place of the jar and the seconds are the author's. The keys are frames on the mouth of the jar, so no place of the lid in the room is worked out. The pitch of the thread is not worked out either: `rise` states it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-open-jar` checks the order, the lid on the mouth of the held jar from `seated` to `loosened`, its turn of 60 degrees about the mouth, its rise clear of it and both grips.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.openBottle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same declarations as the jar's, on the mouth of the bottle: a carry and a reach for the bottle, and a custody move for the cap through three keys on the mouth.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The turn, the rise in it, the way off, the place of the bottle and the seconds are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-open-bottle` checks the order, the cap on the mouth of the held bottle from `seated` to `loosened`, its turn of 60 degrees about the mouth, its rise clear of it and both grips.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.wrenchTurn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A drive of the mechanism primitive turns the joint of the fastener by one angle a throw. Reach goals hold the mouth of the wrench on the live fastener through each throw and above it between two of them. The template adds the phases.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The number of throws, the angle, the clearance and the seconds are the author's. The angle by which the wrench goes back is the sum of the throws made, as the documentation says; no joint of the arm is worked out.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-wrench-turn` plays two throws. It asks for the order, the wrench on the bolt through each throw, its grip round the bolt by 60 degrees in each and back by 60 between them, the wrench above the bolt at the end and the grip.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.drill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A custody carry holds the drill, a held drive of the hand primitive keeps the trigger pressed, and the trace primitive leads the bit in and out.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two points of the bit, their frame and the seconds are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-drill` checks the order, that the tip goes in and is back where it was, the grip, and a trigger that is out at the start, 2 mm in with the index on it from `feed` to `withdrawn` and out again at the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
