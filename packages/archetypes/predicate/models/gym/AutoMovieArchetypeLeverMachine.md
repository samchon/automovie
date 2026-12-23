# src/models/gym/AutoMovieArchetypeLeverMachine.ts#AutoMovieArchetypeLeverMachine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two arms on one axis carry a roller or two handles beside a seat, and the selected plates of a stack rise as they swing. Frame, seat, lever and stack are declared with one hinge and one slider that follows it. The compiler turns the arms, lifts the plates and weighs the whole.

What is missing: the stack does not pull the lever back, and its cable is drawn straight. The lines in `createLeverMachine.ts` wait for the engine's line with one tension, as their tag says.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every length, angle and weight is the author's own. The heights of the lifted and the resting plates follow from the selected weight by declared arithmetic. The case takes the frame's height of 39 inches, a seat pad of 22 by 17 by 2 inches and a back pad 15 long and 2 thick from the Titan leg extension and curl machine; the other figures are authored.

What is missing: `createLeverMachine.ts` asks by hand that the arms swing beside the seat, that the stack stays under its beam and that both handles fit between the arms. A relation between named parts, which the compiler judges, replaces these rows.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests build a leg extension, a prone and a seated leg curl and a chest press. They follow the end of the lever round its axis at three places of the swing, find the selected plates risen by their share while the others and the seat stay, and read the weights. They read the roller, the grips, the bench without a back and the roller over the thighs, and see four refusals.

What is unproven: `AutoMovieArchetypeLeverMachine.test.ts` has not run; a run that passes repairs this section.

- satisfied: false
