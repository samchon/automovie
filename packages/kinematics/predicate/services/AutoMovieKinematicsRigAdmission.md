# src/services/AutoMovieKinematicsRigAdmission.ts#AutoMovieKinematicsRigAdmission.admit

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`admit` calls `admitRig` in `src/internal/staging-reading/`. Everything below it reads the lists of the rig: links, joints, ranges, masses, sites, couplings and maps. A name is compared with other names and has no other meaning. The test "no name has a meaning" replaces every id of four rigs by other text and gets the same numbers. The constants are the tolerance of a unit length, 1e-6 from the contract of a rigid transform, the rounding of a sum of products, and half a turn.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- Order of links and coordinates: depth first with a stack of its own, after `CreateDepthFirstReordering` and `AssignCoordinates` of Drake (`orderRigLinks.ts`, `layRigOut.ts`).
- Mass: no principal moment above the sum of the two others, the rule and the rounding of Drake's `rotational_inertia.cc`. It is decided by a factorization without exchange of rows of half the trace less the inertia (`checkRigMass.ts`). The size of a miss comes from the closed solution of the cubic by Smith, 1961 (`leastPrincipalValue.ts`).
- Outline: `planarRingFailure` of the geometry package names a repeated corner, a missing area or a crossing.
- Rings of joints, of dependent ranges and of tables: strongly connected components by `AutoMovieGeometryDependency.couple`.
- Couplings: interval arithmetic over the ranges.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsRigAdmission.test.ts` admits two bearing chains with ball joints, four bearing chains on two carriers, a sliding base with driven hinges, a hub with six equal legs, 200 random trees of up to 80 links and a chain of 500. It counts subtrees, order of permutations, sums and rows from the declaration alone, and breaks the rules of every list of a rig.

A rig with loose parts is refused with the kind `unsupported`, so the promise does not hold for a cord, a sheet or a soft volume. Repair: check their matter in `admitRig.ts`, where the refusal stands.

- satisfied: false
