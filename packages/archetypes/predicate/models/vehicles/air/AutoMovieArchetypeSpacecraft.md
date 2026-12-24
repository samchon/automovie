# src/models/vehicles/air/AutoMovieArchetypeSpacecraft.ts#AutoMovieArchetypeSpacecraft.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This is a set and not a real craft: a hollow cabin of panels with a hinged rear hatch, a walkway, two handrails, a seat and a console. It has no engine, wings or landing gear, and the console has no working control.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The nose takes three tenths of the length and narrows to six tenths of the width, both authored shares. Seat, console and handrails have fixed authored sizes in metres, and the weight comes from the density of aluminium over the panels.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cases put the opening at the rear on the level of the cabin floor and the walkway, and seat the crew behind the console. A unit test swings the hatch with its handle through 90 degrees while walkway and handrails stay, and reports a hatch 0.4 m wide. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
