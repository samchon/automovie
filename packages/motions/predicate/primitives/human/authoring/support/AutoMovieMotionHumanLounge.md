# src/primitives/human/authoring/support/AutoMovieMotionHumanLounge.ts#AutoMovieMotionHumanLounge.prepareLounge

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One `support` operation comes back with its clock. It lists the parts that bear, the places they bear on and the authored posture at each instant. The outcome is a body at ease against its supports, on its seat or on its feet. Finding the joints that put the back, the forearms and the soles onto those places is the compiler's work, and so is the balance over them. It solves one contact of the trunk today, so a back that bears together with the seat is refused; the `@todo` at the function waits for a solve over several.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The settling, the stay and the way back are the author's seconds. The helper adds the contacts of the pelvis and of each foot that is not drawn up, and names when every contact starts and ends. It reads no measure of the seat or of the body and derives no angle from them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanLounge.test.ts` sits two bodies down in an armchair of their own size and slumps each into the backrest, twice; that play fails until the compiler solves the back and the seat together. It asks for the seconds of the settling and of the stay, a chest that goes back and comes forward again, an open contact of the back while it lounges, a pelvis that never leaves the seat and a seated end. Another play stretches the left leg out on the floor and draws it back while the right sole stays. A hand laid on a place six metres away must be refused on that arm. A hand wrapped round a part of the body itself is not played.

- satisfied: false

# src/primitives/human/authoring/support/AutoMovieMotionHumanLounge.ts#AutoMovieMotionHumanLounge.bear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The same support is declared on a clock of the caller, so that a face, a gaze or the hands can share its instants. The outcome is the bearing alone: no phase and no second is stated here. The compiler solves the contacts and the posture between them as it does for `prepareLounge`. A standing body with its back on a wall is refused today, because the engine judges balance over a floor alone; the `@todo` at `bear` names it.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The posture, the places and the lifts reach the operation as the author gave them. The function only fixes which named instant opens and closes each contact: they open at `lounging` and close at `leaving`.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite leans two standing bodies back on a wall, twice each, on phases of its own. It asks for a back that bears between the two named instants and not at the start, for soles that stay and for a standing end. It stays red until the engine judges a balance over a wall. The refusal of a place past the arm is asked through `prepareLounge`, whose helper declares the contacts of both functions.

- satisfied: false
