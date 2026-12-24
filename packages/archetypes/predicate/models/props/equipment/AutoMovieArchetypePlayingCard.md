# src/models/props/equipment/AutoMovieArchetypePlayingCard.ts#AutoMovieArchetypePlayingCard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A white card lies face down with a red back inside its border and an ace of the chosen suit below. Given measured stock it is a limp sheet held at the pinch, which the compiler bends. The two printed markings stay flat when it does, because no marking follows a bent part; the `@todo` beside them in `createPlayingCardArchetype.ts` marks the place.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Stock thickness and mass must be stated. The poker format fills width and length when the author gives none, and border and pip follow the width unless they are stated.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

One test edits the stock and sees the top socket, the pinch and the mass change with it. Another measures the back inside its border and all four suits below, `limpProps.test.ts` finds the sheet only where its stock is given, and the cases lay a bridge card and report one without width. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
