# src/models/furniture/AutoMovieArchetypeLectern.ts#AutoMovieArchetypeLectern.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hollow cabinet with a sloped top carries one reading surface that falls toward the speaker and ends in a front ledge. Paper lies on it. Width, depth, height, slope and both boards are dimensions, and the compiler refuses a cabinet lower than its slope or without an inside.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Projection laws in the draw turn the surface's depth into a run and a rise and its thickness into the height it stands over the cabinet. The compiler evaluates them, and the cabinet's corners name them, so the surface lies on the slope at any angle.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`furnitureCases.ts` runs the reading plane from the front ledge up to the full height at the back and lays it on the cabinet. `tableCases.ts` repeats that for a steeper and higher lectern of an author's sizes, with two refusals. The changed and the new cases have not run.

- satisfied: false
