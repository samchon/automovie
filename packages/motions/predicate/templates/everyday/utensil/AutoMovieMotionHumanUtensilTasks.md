# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.turnFastener

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One tool drive of the grip primitive mates the held wrench with the fastener, turns its joint and withdraws. The template adds the phases.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The angle, the clearance and the seconds are the author's and are passed on as they are.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No case plays the turn. The unit test only checks that the act is refused, and the missing prop named, while the wrench or the fastener is not in the scene.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.crankJack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One drive of the grip primitive closes the hand on the handle, swings it about its own hinge and lets go.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The angle and the seconds are the author's, and the way of the hand follows from the hinge of the model.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No case plays the crank. The unit test only checks that the act is refused without the jack.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.reseatWheel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One custody placement holds the wheel in both hands, goes out to a stage off the hub and mounts it again.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stage off the hub is the author's clearance along the axis of the hub, stated as a place and not worked out. The seconds and the hands are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No case plays the withdrawal and the mounting. The unit test only checks that the act is refused without the wheel or the hub.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.serviceWheel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The service is a chain of other templates in a fixed order: kneel, take the wrench, loosen, jack up, take the wheel, reseat it, jack down, tighten and lay the wrench away. It declares no operation of its own.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every angle, place, posture and length of time is the author's. The wheel is taken without a lift, since it hangs on its hub.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The unit test checks the order of the acts in the chain and that the chain it is added to stays as it was. No case plays the service.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.snip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A custody carry keeps the scissors in the hand, and a held drive of the hand primitive opens and closes them by the thumb.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds are the author's. How far the blades open belongs to the joint of the model.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-snip` checks the order, that the thumb ring goes away and comes back to where it was, that the wrist stays where it is, and the grip all the while.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.pinchChopsticks

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A custody carry keeps the sticks in the hand, and a held drive of the hand primitive closes the upper one by the index finger.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The seconds are the author's. The closed and the open place belong to the joint of the model.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-chopsticks` checks the order, that the site under the index finger moves to the pinch and is back at the end, and that the hand still grips. That the two tips meet is not judged.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two custody carries keep the knife and the fork, and the trace primitive leads the blade along the path.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The points of the path, their frame and the seconds are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-cutlery` checks the order, that the blade moves over the cut while the fork stays, and that both hands still hold.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.scoop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One custody move takes the spoon through three keys, and a custody transfer mounts the portion on it. The act states that it may be cut to a hand that goes to the face while the grip is kept.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three poses and the seconds are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-scoop` checks the order, that the spoon rises between the two instants and that the hand still grips. The portion has no case.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.sweep

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One shared path of the custody primitive with two hands takes the tool to the far pose and back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses, the frame and the seconds are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-sweep` checks the order, that the face of the tool goes over the floor and is back at the end, and both grips. It is played with a mop in place of a broom.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.mop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One shared path of the custody primitive with two hands takes the tool to the far pose and back. Both hands reach for the shaft first where the author gives the seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses, the frame and the seconds are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-mop` checks the order, that the pad goes over the floor and is back at the end, and both grips. The height of the pad is not judged by that case.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.vacuum

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One path of the custody primitive with one hand takes the cleaner to the far pose and back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses, the frame and the seconds are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `task-vacuum-stroke` asks for the floor head out by the stated length at `forward` and back at `recovered`, on the floor throughout, with one hand on the handle and the other free.

- satisfied: true

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.cleanFloorAlongPath

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One shared path of the custody primitive takes the tool through all strokes, with one hand or two. The steps are footfalls of the base primitive on the instants of the strokes, and the trunk, head, face and eyes come from their own primitives.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place of each pass, the two poses of the tool in it, the soles and all seconds are the author's. No number of strokes or steps is derived from the length of the way.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `housework-mop-way` and `housework-vacuum-way` check the order of two passes, the way of the head out and back, its height over the floor from the first stroke to the end, the step that goes with each stroke and the foot that then stays, and the grips. The vacuum case also checks the free hand. The lean of the trunk and a broom are not judged by a case.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.openJar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A custody carry steadies the jar in one hand while a custody move takes the lid through two keys with the other one.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both poses of the lid, their frame and the seconds are the author's. The pitch of the thread is not worked out.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-open-jar` checks the order, the lid on its place as it is loose, its rise after that and both grips. The turn of the lid is not judged.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.openBottle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A custody carry steadies the bottle in one hand while a custody move takes the cap through two keys with the other one.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both poses of the cap, their frame and the seconds are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-open-bottle` checks the order, the cap on its place as it is loose, its rise after that and both grips. The turn of the cap is not judged.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.wrenchTurn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One custody move takes the held wrench through two keys about the fastener.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both poses, their frame and the seconds are the author's. The act drives no joint of the fastener.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-wrench-turn` checks that the end of the wrench is on the bolt and gripped as the turn is done. The angle of the turn is not judged by that case.

# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.drill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A custody carry holds the drill, a held drive of the hand primitive keeps the trigger pressed, and the trace primitive leads the bit in and out.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two points of the bit, their frame and the seconds are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `utensil-drill` checks the order, that the tip goes in and is back where it was, and the grip. The travel of the trigger is not judged by that case.
