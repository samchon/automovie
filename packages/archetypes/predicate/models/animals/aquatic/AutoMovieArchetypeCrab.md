# src/models/animals/aquatic/AutoMovieArchetypeCrab.ts#AutoMovieArchetypeCrab.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `build` and `colors`. A review of the springs, cords, cloth, bends and formings in the source it reaches found no computed or stiff stand-in that breaks this clause.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

In `src/internal/jointed-legs/declareJointedBuild.ts`, the AABB bounding-box overlap loop (`rodBounds` / `bounds`) is removed; structurally joined attachment pairs declare authored seating depths directly from their part sizes for the compiler to admit.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/animals/aquatic/AutoMovieArchetypeCrab.test.ts#a crab carries the stated shell, claws, legs and eyes at its measured width and mass` measured a shell 120 mm wide and 98.4 mm long on a 180 g crab. It checked the four finishes on the shell, both eyes, both claws and their fingers, and both bones of all eight walking legs. It passed at `01baf668dff` with working changes on 2026-12-30 at 11:50 KST.

`src/executable/cases/crabCases.ts` replaces the build in `crab-of-a-lobster's-build` and `crab-lobster-tail-curled` and measures the fan before and after a 90 degree turn. The same file exercises claw motion, hip and knee limits and zero mass. `src/executable/internal/animalDetails.test.ts` compares the high detail surfaces with their cells within 4 mm. Unit job `162719699571` at `3697a12c2d5` predates the new measurements. Verify these cases in the full suite.

- satisfied: false

# src/models/animals/aquatic/AutoMovieArchetypeCrab.ts#AutoMovieArchetypeCrab.part

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

`part` delegates to its own `declareCrabPart`: lengths in metres, mass in kilograms, the shell standing over the origin, walking legs and pincers as hinged chains with their limits, mirrored left and right, and the foot, claw and `top` sites. It composes shared part helpers only.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Leg roots are spaced evenly along the shell from the stated count and weights are shares the compiler allocates, and a leg count that cannot be built is reported. The fitted floor constant is gone, and `declareLimbChainPart.ts` no longer solves a leg's floor contact: it states each bone's resting turn as its axis, length, signed rise and sense, writes the last bone's rise as the pad radius less the summed root height, and the compiler solves the angle.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/animals/aquatic/AutoMovieArchetypeCrab.test.ts` reads detail against physical parts, `src/internal/animal-parts/declareLimbChainPart.test.ts` the mirrored claw tips and their joints, and `AutoMovieArchetypeAquaticParts.test.ts` that width and leg count change the model and that high detail keeps it.

`src/models/animals/AutoMovieArchetypeAnimalParts.test.ts` passed at `eef76402501` with working changes. Only the shell changed drawing with the bevel inset. Changing rubber to wood reached the physical material. At 120 mm shell width, three pairs of feet lay at longitudinal positions of 30, 0 and −30 mm. Every upper and lower hinge accepted the endpoints and midpoint and refused a degree beyond either limit. The separate contact case placed the top contact 62.4 mm up, with corners 60 mm to each side and 45.6 mm fore and aft. Verify these cases in the complete unit suite.

- satisfied: false
