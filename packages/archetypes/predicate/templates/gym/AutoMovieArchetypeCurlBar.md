# src/templates/gym/AutoMovieArchetypeCurlBar.ts#AutoMovieArchetypeCurlBar.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/gym-apparatus/gym-parts/declareCurlBarPart.ts#declareCurlBarPart`. It declares the bent rods, symbolic slant lengths and two mirrored pairs of grip sites. `sleevedFrame` assigns the frame mass, passes each side’s plates, fit specification and clearance through `barSleeves` to `AutoMovieArchetypeSleeve.part`, and mounts both sleeves with `sleevedBar`. It forwards the grips, mounts and spins and declares the mirror relation for the two sleeves. Geometry and Physics evaluate the slants, plate fits, bearings and mass.

- satisfied: true
