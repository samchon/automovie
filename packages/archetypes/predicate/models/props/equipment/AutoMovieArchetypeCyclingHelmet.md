# src/models/props/equipment/AutoMovieArchetypeCyclingHelmet.ts#AutoMovieArchetypeCyclingHelmet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An open oval wall and a cap that closes it at the dome's ring form the shell, at the author's width, height, depth, thickness and mass. Each hand's place is declared as a ray onto the side wall, and the compiler finds where it lands and keeps it off the cap. It is a closed shell without vents, straps or padding, and nothing matches it to a head.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Three rings and a flat top are lofted at stated heights and outlines. An author who states none gets a brow at 0.55 of the height, a cap as thick as the wall, and outlines of 0.86, 0.55 and 0.12 of the rim. The inner wall is the outer one less the stated thickness on both axes.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The helmet spans its three measures, the head seats under the cap, and the two side holds mirror each other on the wall. A second helmet with every size stated seats the head at its own height and closes wall to cap, and four wrong ones are reported.

What is unproven: the first case failed on lines along a seam of the shell and has not run since they were moved, and the own-size and reported cases in `divingCases.ts` have never run. A passing run repairs this section.

- satisfied: false
