# src/models/vehicles/air/AutoMovieArchetypeSpacecraft.ts#AutoMovieArchetypeSpacecraft.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This is a fictional craft: a hollow cabin of panels with a hinged rear hatch, a walkway, two handrails, a seat, and a console with an attitude stick and a thrust lever. An author may leave the walkway out and add two engine bells. It has no wings or landing gear and rests on its flat underside.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The nose takes three tenths of the length and narrows to six tenths of the width. These shares, the sizes of seat, console, controls and handrails, the density and the colours stand in `BUILD`, and an author replaces any of them. The compiler weighs the panels by the density.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cases put the opening at the rear on the level of the cabin floor and the walkway, and seat the crew behind the console. A unit test swings the hatch with its handle through 90 degrees while walkway and handrails stay, and reports a hatch 0.4 m wide. A case builds a craft 12 m long with bells and tilts its stick. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
