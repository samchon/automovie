# src/templates/animals/AutoMovieArchetypeCrab.ts#AutoMovieArchetypeCrab.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/aquatic/animal-parts/declareCrabPart.ts#declareCrabPart`, which composes only `@automovie/interface`, public primitives and owned helpers in `src/internal/templates/aquatic/`. When `build` is provided it delegates to `src/internal/templates/aquatic/jointed-legs/declareJointedBuildPart.ts#declareJointedBuildPart` over `{ ...CRAB_BUILD, ...input.build }` and `{ ...CRAB_COLORS, ...input.colors }`, emitting root-level `ellipsoid`/`strut`/`ring` leaves, `fixed`/`hinge`/`ball` joins, mirror pairs and `foot` sites using symbolic `AutoMovieArchetypeMeasure` expressions (`sqrt`, `sum`, `ratio`, `product`) for non-axial unit vectors. Otherwise it names the shell, paired limb chains and claw chains from authored width, leg-pair count, mass and material. Symbolic and invalid values (including `massKg: 0`) pass unchanged as `totalKg` into the assembly; the Geometry, Kinematics and Compiler owners evaluate shapes, joints, mirrored pairs, mass and findings.

Unresolved path: `src/internal/templates/aquatic/jointed-legs/declareJointedBuildPart.ts:54-55` normalizes vectors with host `Math.abs`; owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false
