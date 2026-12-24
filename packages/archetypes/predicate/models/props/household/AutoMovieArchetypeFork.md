# src/models/props/household/AutoMovieArchetypeFork.ts#AutoMovieArchetypeFork.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The fork is a round handle with a flat plate that is cut into two to five parted tines beyond a whole bridge. The compiler splits the plate into solids that keep the gaps open. It has a precision grip and an axial contact at the tines' tip.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The plate and the grip's diameter are stated by the author, and the handle takes what the plate leaves of the length. Length and weight are one IKEA fork's where the author states none. Four sizes have an authored default the author may replace: the plate's 2 mm, a hold of 12 cm, tines over three quarters of the plate and four of them. Tines and gaps share the width in equal strips. Reaching or piercing food is not modelled.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeFork.test.ts` builds forks of two, three and four tines, sends a line through every tine, every gap and the bridge, and reads every size the author states. Tines as long as the plate, a plate as long as the fork and a plate without thickness are reported. The tableware cases find the contact at the tines' tip and report a negative grip diameter. The lines are corrected after a run that counted a tine's inner seam, and not run since.

- satisfied: false
