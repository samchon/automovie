# src/models/vehicles/land/AutoMovieArchetypeLimber.ts#AutoMovieArchetypeLimber.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A frame on one axle carries a hollow ammunition chest of a floor, four walls and a hinged lid. A pole runs ahead, a pintle behind takes a gun's trail, and the chest's floor is a site for its load.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Chest, frame, pintle height, pole, track and wheel build are dimensions, and the read limber fills those its author leaves out. The frame's section and the pintle's length are named authored measures. No force on pole or pintle is computed here.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A case opens the lid, measures 40 in between the chest's end walls and finds nothing over its floor. A chest wider than the space between the hubs is reported, and the cart tests stand both wheels on the floor. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
