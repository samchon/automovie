# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.loadLaundry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One custody placement carries the bundle to the receiving frame, keeps the grip for the dwell and draws the hand back. The template adds the three phases it is timed by.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The receiving frame, the setback, the retreat and all seconds are the author's and are passed on as they are.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `household-load-laundry` checks that the bundle is loaded before it is released, that its face is on the receiving place while the hand still grips it, and that the hand has let go at the end. The straight setback and retreat are not judged by that case.

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.washDish

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The held sponge goes through four keys of one custody move in the frame of the dish.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses and the seconds are the author's. The first pose is used again as the end of the scrub, and nothing is derived from it.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `household-wash-dish` checks the order of the scrub, that the sponge goes away over the floor plan and comes back to where it began, and that the hand keeps it. The lift off the dish is not judged by that case.

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.chopOnBoard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The held knife goes through three keys of one custody move in the frame of the board.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three poses and their seconds are the author's and are passed on as they are.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `household-chop-on-board` checks that the knife is raised before it cuts, that it comes down between the two and that the hand keeps it to the end. The edge at the board is not judged by that case.

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.takeMedicine

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The held cup goes through four keys of one custody move in the frame of the mouth.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses of the cup in the frame of the mouth and the seconds are the author's. The tipped pose is held by naming it at two instants.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `household-take-medicine` checks the order of the raise, the tip and the lowering, that the lip of the cup is on the mouth at the raise and at the tip, and that the hand keeps the cup. A swallow is neither declared nor judged.

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.useInhaler

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One custody move brings the inhaler to the mouth, keeps it there and lowers it. A digit sequence of the same hand presses over the time it is kept there.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses, the press and the seconds are the author's. Both operations read the same named instants.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `household-use-inhaler` checks that the seal comes before the press, that the mouthpiece is on the mouth at both, and that the hand keeps the inhaler to the end. The angles of the pressing digit are not judged by that case.

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.dropObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A custody launch gives the prop up at the velocity the hand has, and a hand shape relaxes the fingers after it. The fall belongs to the compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The prop, the hand and the two lengths of time are the author's. No velocity or fall is worked out.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `release-dropped-cup` checks that the hand grips the cup as the film starts and not as it ends, and that the cup is lower at the end than at the release. The relaxed fingers are not judged by that case.

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.washAndDryDishes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The sponge and the towel are two props of `handledBeat`, which uses the grip, custody and reach primitives. The dish is a held prop with one goal for each face, for the rinse and for the towel, set down by a custody placement or brought back by the arm. The trunk, head, face and eyes come from their own primitives.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The round of the sponge is the reach primitive's own course, two waves of the author's radius a quarter of a turn apart. Every place, count and length of time is the author's. How far the sponge can press and how the arms share the space are left to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `housework-dishes` checks the order of the work, the distance of the sponge from the middle of each face all the while, its way over the breadth of the circle in half a round, the place of the plate under the water, the towel's distance from the middle and its first stroke, the hand that keeps the plate, the other hand off the sponge once the towel is used, and the plate that stays where it is set. Cases without a rinse, a towel or a rest are not declared.

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.makeBed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The cover and the pillow are each shared by two hands on a path of the custody primitive. The palms stroke by the reach primitive, and the corner is held by an arm goal of the other hand. The stages follow one another on one clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The poses, places, counts and seconds are the author's. The template only names the instants of the shakes. The way of the trunk is the author's lean and is not derived from the height of the bed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `housework-bed` checks the order of both stages, the grips on the cover and on the pillow, the way of the cover and that it then stays, each palm's first sweep outward at the height of the cover, every shake down and up, and the place of the pillow. `housework-tuck-corner` checks the lift of one palm, that it stays up, and the push and the return of the other one, without a bed. That the cover and the mattress keep their form is a limit of the act and is not judged.

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.hangAndIronLaundry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A garment and an iron are each one prop of `handledBeat`. The hanger is a custody placement of the other hand, the steam button is driven by the thumb through the hand primitive, and the palm that holds the cloth is an arm goal.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places of the garment on the hanger, the points of the passes, their number and all seconds are the author's. The template names the instants and repeats the points as often as stated.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `housework-hang` checks the garment's distance from the hanger at each place, that it is then on the hanger to the end, the rise of the hook onto the rail and that both hands have let go. `housework-iron` checks the grip, the soleplate at the height of the board through all passes, the first pass, the other palm on the cloth and clear of the iron, and the iron on its heel at the end. The steam button's travel is not judged by a case.

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.waterPlant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The can is one prop of `handledBeat` with three stops for each plant: over it, a stroke of the tilted rose from side to side, and level again. The other palm is an arm goal, and the head and eyes come from the gaze primitive.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rose is placed by the author's metres from the soil, turned as the can stands and pitched by the author's angle. Where the can, the hand and the elbow are then is left to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `housework-water-plants` checks two plants in order, the grip, the height of the rose over the soil and its distance from the middle all the while, the first sweep, the rise and the fall of the rear handle as the can is tilted and set level, and the can that stays where it is put. The palm of the other hand has no case.

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.operateCurtainsAndWindow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One hand drives the joint of the prop through the grip and mechanism primitives behind `drivenBeat`. The other hand holds the second edge of a curtain by a grip, or lies beside the handle by an arm goal.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The table `COVERINGS` names the joint and the handle of each kind. The travels, each stated from where the joint stands as the action is entered, and their seconds are the author's. The parts that follow the joint belong to the model.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `housework-curtains`, `housework-blinds-tilt`, `housework-blinds-lift` and `housework-window` check the order of the instants, the grip from first to last, the metres of the edges, the cord, the bar and the sash, and that the thing stays where it was left. The tilt case bounds only the turn of the wrist and not the angle of the slats. A curtain on its wand has no case.
