# src/models/props/equipment/AutoMovieArchetypeStageJacket.ts#AutoMovieArchetypeStageJacket.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A stiff jacket is declared as flat body panels, two square sleeves open at both ends, a pull that slides up the front and a pocket in each front: a mouth cut through the panel and a bag behind it. The compiler moves the pull and reads the openings. Nothing here drapes, and the track fills the opening however high the pull stands; a jacket that is worn as cloth or closed by its zipper is a garment.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author gives body, sleeves, zip travel and weight. Panel thickness, collar, track, pull, pockets and the shoulders' holds are dimensions too, with authored values or shares that an author's own figure replaces. Constraints keep the collar over the track, the sleeves outside the side seams, the middle open and each pocket within its front.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The panels hang from the sleeves' depth to the hem, each sleeve keeps its clear width down to its exit, the pull travels its stated way and no farther. Zipper stops that would pass the hem are reported. A named case reads a jacket with deep pockets of its author's sizes, and three report a pocket through the hem, one past its front and fronts that meet. The cases and the changed panel test are written and have not run.

- satisfied: false
