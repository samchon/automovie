# src/models/vehicles/water/AutoMovieArchetypeCanoePaddle.ts#AutoMovieArchetypeCanoePaddle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A straight single-bladed paddle gives one hand its T-grip and the other the shaft. It is one rigid piece of wood, and its blade's even thickness is stated.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, blade and mass are one maker's 56 in paddle until the author states others, and the remaining sizes are authored references. The compiler places the T-grip across the shaft's end.

`createCanoePaddleArchetype.ts` keeps the lower hand between the blade and the T-grip by two sums particular to this paddle. The repair is a general check in the compiler that a grip lies wholly on its carrier, which the `@todo` there names; the sums stay until it reports the same paddles.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

One case ends the read paddle in its blade tip 28 in from the middle, facing away from the shaft and narrower than the blade, with the T-grip flush with the other end. Another builds a longer paddle of stated sizes, and a lower hand on the blade is reported. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
