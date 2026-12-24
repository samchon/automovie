# src/models/sport/court/AutoMovieArchetypeBowlingLane.ts#AutoMovieArchetypeBowlingLane.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Approach, foul line, lane and two flat-bottomed gutters are boxes joined edge to edge, and ten thin discs mark the pin spots. Each spot is anchored one spacing and one turn from a spot of the row before it, so the compiler lays out the triangle. A gutter hangs its own drop below the lane's edge.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Eleven sizes are parameters. The author states any of them, and an unstated one is the USBC's or, for the slab, the gutter's drop, the foul line and the spots, a reference that its document calls authored. A seed moves only the lane's width, within half an inch of 41.5 in. Relations between the parts keep every spot on the lane and the spots apart, and one constraint keeps the gutter's floor beside the lane.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`court-bowling-lane` measures the USBC's lane, approach and all ten spots; `court-bowling-lane-short` measures the same places on a lane at an author's own metric sizes, and three rows report a layout that a relation or the constraint forbids. The short lane, nine of the spots and the faults are written and have not run.

- satisfied: false
