# src/models/furniture/AutoMovieArchetypeHighChair.ts#AutoMovieArchetypeHighChair.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A seat between two sides and a back stands on four splayed legs and takes one small sitter. Where the author asks for a tray, it lies on the sides before the child and takes plates and hands. Footprint, seat, shell, sides, legs and tray are dimensions, and the compiler refuses a tray that misses the sides. A belt and a footrest are not part of it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each leg runs from under the seat's corner to the matching corner of the footprint, one radius in at both ends, and the strut finds its own lean and length. The back is as wide as the seat and its two sides, and reaches from the seat's underside to the stated height.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`furnitureCases.ts` finds the seat contact in the middle of the front edge facing up, the back behind it up to the full height and every leg inside the footprint. `seatCases.ts` lays a tray on the sides of a chair of an author's sizes and states three refusals. The changed and the new cases have not run.

- satisfied: false
