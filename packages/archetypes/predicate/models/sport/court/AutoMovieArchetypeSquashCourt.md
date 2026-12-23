# src/models/sport/court/AutoMovieArchetypeSquashCourt.ts#AutoMovieArchetypeSquashCourt.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Front wall, back wall and tin are boxes, and each side wall is an extruded outline whose top falls from the front line to the back line. The compiler extrudes and places them, each by its inner face on the edge of play. The floor is the scene's ground, so no floor part is declared.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The floor, the three line heights, the tin's depth and the walls' thickness are parameters whose unstated values are the federation's court and two authored thicknesses. The T is the short line's distance taken from the front wall, as a sum the compiler works out. Two constraints keep the short line on the floor and the tin below the out line.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`court-squash` checks 9.75 m and 6.4 m between the inner faces, the front wall's 4.57 m out line, a tin that tops at 48 cm and where the T lies. `court-squash-practice` checks a smaller court with thicker walls at an author's own sizes, and two rows refuse what the constraints forbid. The practice court, the T and the refusals are written and have not run.

- satisfied: false
