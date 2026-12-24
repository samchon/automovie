# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.loadLaundry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One custody placement carries the bundle to the receiving frame, keeps the grip for the dwell and draws the hand back. An opening is one goal of the held bundle before it. The template adds the phases it is timed by.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The receiving frame, the opening, the direction of the arrival, the setback, the retreat and all seconds are the author's and are passed on as they are.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `household-load-laundry` checks that the bundle comes down from above, that its face is on the receiving place from then to the end, and that the hand holds it as it lies down and is away from it at the end. `household-load-laundry-opening` checks the place of the bundle in the opening as well.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.washDish

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The held sponge is one prop of `handledBeat`, which strokes its `face` between two places by the reach primitive and then lifts it. The trunk, head, face and eyes come from their own primitives.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two ends of the stroke, the count, the metres off the dish and the seconds are the author's. The place it is lifted to is stated in the frame of the first end. The pose of the hand is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `household-wash-dish` checks the order of two strokes, that the face of the sponge is on the dish and looks at it all the while, its way there and back, that both strokes turn at one place, the lift off the dish, and the hand that keeps the sponge.

Unproven: the case is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.chopOnBoard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The held knife is one prop of `handledBeat` that goes to a place over the board and to one on it for each cut. The trunk, head, face and eyes come from their own primitives.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every place is the author's board frame with the author's height and the way between two cuts, multiplied by the number of cuts before. The knife is turned so that its edge looks down. The seconds are the author's. The parted food is tagged `@todo` in the source.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `household-chop-on-board` checks the order of three cuts, the height of the edge before and after each cut, the edge on the board at each cut and looking down at it all the while, the way between the cuts and the hand that keeps the knife.

Unproven: the case is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.takeMedicine

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The held cup is one prop of `handledBeat` with two stops at the performer's own mouth. The gulp is an oral habit of the face primitive. The trunk, head, face and eyes come from their own primitives.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lip of the cup is placed before the mouth by the author's metres and tipped by the author's degrees, turned with the mouth. The seconds of the gulp are divided evenly over its four parts. The pose of the arm is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `household-take-medicine` checks the order of the raise, the tilt, the gulp and the lowering, that the lip of the cup is at the mouth from the raise to the lowering, its angle before and after the tilt, that the cup tips to the face and not away from it, and that the hand keeps the cup and takes it down. The face of the gulp is not judged by that case.

Unproven: the case is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.useInhaler

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The held inhaler is one prop of `handledBeat` with one stop at the performer's own mouth. A digit sequence of the same hand presses while it is there. The trunk, head, face and eyes come from their own primitives.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The gap to the mouth, the press and the seconds are the author's. The mouthpiece looks into the mouth and is turned with it. Both operations read the same named instants.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `household-use-inhaler` checks that the seal comes before the press and the press before the breath, that the mouthpiece is at the mouth and looks into it from the seal to the lowering, that the canister is over it, that the pressing digit is back for the breath, and that the hand keeps the inhaler and takes it down. The angle of the digit at the press is not judged by that case.

Unproven: the case is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.dropObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A custody launch gives the prop up at the velocity the hand has, and a hand shape relaxes the fingers after it. The fall belongs to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The prop, the hand and the two lengths of time are the author's. No velocity or fall is worked out.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `release-dropped-cup` checks that the hand grips the cup as the film starts and not as it ends, and that the cup is lower at the end than at the release. The relaxed fingers are not judged by that case.

Unproven: the case is written, not run, and no case judges the relaxed fingers. Repair: judge their bend at the end and run the case when the engine is finished.

- satisfied: false

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.washAndDryDishes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The sponge and the towel are two props of `handledBeat`, which uses the grip, custody and reach primitives. The dish is a held prop with one goal for each face, for the rinse and for the towel, set down by a custody placement or brought back by the arm. The trunk, head, face and eyes come from their own primitives.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The round of the sponge is the reach primitive's own course, two waves of the author's radius a quarter of a turn apart. Every place, count and length of time is the author's. How far the sponge can press and how the arms share the space are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `housework-dishes` checks the order of the work, the distance of the sponge from the middle of each face all the while, its way over the breadth of the circle in half a round, the place of the plate under the water, the towel's distance from the middle and its first stroke, the hand that keeps the plate, the other hand off the sponge once the towel is used, and the plate that stays where it is set. `housework-dish-kept` checks the round on one face without a rinse, a towel or a rest, and that both hands keep what they hold.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.makeBed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The cover and the pillow are each shared by two hands on a path of the custody primitive. The palms stroke by the reach primitive, and the corner is held by an arm goal of the other hand. The stages follow one another on one clock.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places, counts and seconds are the author's. The template only names the instants of the shakes. The poses of the cover and of the pillow are whole transforms that the author works out for one bed, and the way of the trunk is the author's lean and is not derived from the height of the bed. The cover that keeps its form and the mattress that stays are tagged `@todo` in the source.

Broken: the author states solved poses of the cover and the pillow. Repair: state the way of the places the hands hold, and let the rest of the cloth follow once a hand can carry a soft thing.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `housework-bed` checks the order of both stages, the grips on the cover and on the pillow, the way of the cover and that it then stays, each palm's first sweep outward at the height of the cover, every shake down and up, and the place of the pillow. `housework-tuck-corner` checks the lift of one palm, that it stays up, and the push and the return of the other one, without a bed. That the cover and the mattress keep their form is a limit of the act and is not judged.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.hangAndIronLaundry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A garment and an iron are each one prop of `handledBeat`. The hanger is a custody placement of the other hand, the steam button is driven by the thumb through the hand primitive, and the palm that holds the cloth is an arm goal.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places of the garment on the hanger, the points of the passes, their number and all seconds are the author's. The template names the instants and repeats the points as often as stated. The place of the steam button is the author's, or that of the archetype's iron as the parameter says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `housework-hang` checks the garment's distance from the hanger at each place, that it is then on the hanger to the end, the rise of the hook onto the rail and that both hands have let go. `housework-iron` checks the grip, the soleplate at the height of the board through all passes, the first pass, the way of the steam button down and back, the other palm on the cloth and clear of the iron, and the iron on its heel at the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.waterPlant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The can is one prop of `handledBeat` with three stops for each plant: over it, a stroke of the tilted rose from side to side, and level again. The other palm is an arm goal, and the head and eyes come from the gaze primitive.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rose is placed by the author's metres from the soil, turned as the can stands and pitched by the author's angle. Where the can, the hand and the elbow are then is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `housework-water-plants` checks two plants in order, the grip, the height of the rose over the soil and its distance from the middle all the while, the first sweep, the rise and the fall of the rear handle as the can is tilted and set level, and the can that stays where it is put. `housework-water-both-hands` checks a can that is held from the start, the other palm on its rear handle over the plant, and the hand that keeps the can.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.operateCurtainsAndWindow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One hand drives the joint of the prop through the grip and mechanism primitives behind `drivenBeat`. The other hand holds the opposite edge of a curtain by a grip, or lies beside the handle by an arm goal.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The author names a joint with its handles, or one of the public table `COVERINGS`, which holds those of the archetypes. The travels, each stated from where the joint stands as the action is entered, and their seconds are the author's. The parts that follow the joint belong to the model.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `housework-curtains`, `housework-curtain-wand`, `housework-blinds-tilt`, `housework-blinds-lift` and `housework-window` check the order of the instants, the grip from first to last, the metres of the edges, the wand, the cord, the bar and the sash, and that the thing stays where it was left. `housework-curtains-stated` checks the same of a curtain whose joint and handles are stated. The tilt case bounds only the turn of the wrist and not the angle of the slats.

Unproven: the cases are written, not run, and no case judges the angle of the slats. Repair: judge a slat's facing at both travels and run the cases when the engine is finished.

- satisfied: false
