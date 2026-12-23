# src/models/gym/AutoMovieArchetypeKettlebell.ts#AutoMovieArchetypeKettlebell.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A steel ball has two straight horns with a round handle across them. One hand takes the handle whole, two hands take a half of it each, or each hand takes the bare part of one horn. The compiler casts the horn onto the ball to find where that part ends. The ball touches the floor at one point, since the flat that a real bell stands on is not modeled in `src/internal/load-models/declareKettlebell.ts`. Height, handle and mass come from one product sheet of a 16 kg competition bell and leave no other size.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The horns stand one handle radius outside the hand's window, and the handle's axis one radius under the height. The two half grips are a quarter of the window from the middle. Two rows in `src/internal/load-models/createKettlebellArchetype.ts` ask by hand that the horns meet the body and that the handle clears it, because a declaration cannot yet say that parts meet or stay clear.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit tests grip the handle on its axis round its own thickness, lay two halves of that grip side by side within the window, and end each horn's grip under the handle and on the ball. They set the horns beside the window and down to the ball's middle. The gym case tops the handle at the bell's height. The tests of the pairs are written and not run.

- satisfied: false
