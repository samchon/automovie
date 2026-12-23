# src/models/props/equipment/AutoMovieArchetypeCyclingHelmet.ts#AutoMovieArchetypeCyclingHelmet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An open oval wall and a cap over it form the shell, at the author's width, height, depth and mass. Each hand's place is declared as a ray onto the side wall, and the compiler finds where it lands. There are no vents, straps or padding, and the shell is not matched to a head.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The inner wall lies the stated thickness inside the outer one on both axes. The shell's width where wall and cap meet is worked out by the source between the two stated widths above and below.

What is hidden: `seam` in `createCyclingHelmetArchetype.ts` interpolates the taper at the seat's height. A cut of one surface at a height in the engine replaces it, and the outline's shares in `CYCLING_HELMET_*.ts` become parameters.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The helmet spans its three measures, the head seats under the cap, and the two side holds mirror each other on the wall. Lines from the middle to just before and just past the inner face find the stated thickness at the front and at the side.

What is unproven: the helmet's case in `divingCases.ts` failed on lines that ran along a seam of the shell and has not run since they were moved off it; a run that passes repairs this section.

- satisfied: false
