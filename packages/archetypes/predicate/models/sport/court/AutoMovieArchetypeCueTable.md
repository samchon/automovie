# src/models/sport/court/AutoMovieArchetypeCueTable.ts#AutoMovieArchetypeCueTable.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The table is a cabinet with six round holes, a leather bag in each, a bed in five boxes and six rail stretches, with pocket, bed and rail contacts. The gaps between the bed's boxes are the pockets' mouths, and a ball that falls through one stays in its bag. The compiler solves the corner cut as the side of a square inscribed in the pocket's mouth.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Cushion height is the drawn share of a ball's diameter, and rail lengths are the bed less its pocket cuts, all as nodes. Both mouths and the ball are drawn within the WPA's tolerances. The bed's depth, the holes and the bags are parameters that no rule sizes, with references named authored. Two constraints leave a ball's width free in a bag above its floor, and a relation between the parts keeps every bag inside the cabinet.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`court-cue-table` sets the cabinet on the floor and the left and head rails against the bed without a gap. `court-cue-table-deep-bags` measures the cabinet, the bed, the cushions and two bags on a table at the rules' other ends, and four rows report what the constraints and the relation forbid. The family sweep draws three seeds, takes each banded size to both ends and expects a fault beyond them. The second table, the faults and the sweep over the two mouths are written and have not run.

- satisfied: false
