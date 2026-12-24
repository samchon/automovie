# src/models/gym/AutoMovieArchetypeKettlebell.ts#AutoMovieArchetypeKettlebell.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A steel ball has two straight horns with a round handle across them, and a flat foot when the author states its width. One hand takes the handle whole, two hands take a half of it each, or each hand takes the bare part of one horn. The compiler casts the horn onto the ball to find where that part ends, and casts down at the foot's rim to find how far up the foot reaches. The foot fills the gap under the ball, where a cast bell is ground flat, so it adds a disc of a few millimetres' height.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The horns stand one handle radius outside the hand's window, and the handle's axis one radius under the height. The two half grips are a quarter of the window from the middle. The product sheet of one 16 kg competition bell gives the height, handle and mass that the author leaves out. The model states that the handle clears the body. A row in `src/internal/load-models/createKettlebellArchetype.ts` still asks that both horns meet the body; geometry's relation of one end of a part to another part replaces it.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit tests grip the handle on its axis round its own thickness, lay two halves of that grip side by side within the window, and end each horn's grip under the handle and on the ball. They set the horns beside the window and down to the ball's middle. They build a small cast bell at an author's own sizes, measure its foot up to where the ball is as wide, and refuse horns beside the bell, a handle in it and a foot wider than it. The gym case tops the handle at the bell's height. Until continuous integration runs them on this source, the section stays open.

- satisfied: false
