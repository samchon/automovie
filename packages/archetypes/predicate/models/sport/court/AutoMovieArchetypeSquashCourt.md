# src/models/sport/court/AutoMovieArchetypeSquashCourt.ts#AutoMovieArchetypeSquashCourt.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Front wall, back wall and tin are boxes, and each side wall is an extruded outline whose top falls from the front line to the back line. The compiler extrudes and places them. The floor is the scene's ground, so no floor part is declared.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Court length, width and line heights are the federation's constants; the 10 cm walls are an authored thickness. The T contact is the short line's distance taken from the front wall.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Its case checks 9.75 m and 6.4 m between the inner faces, the front wall's 4.57 m out line and a tin that tops at 48 cm.

- satisfied: true
