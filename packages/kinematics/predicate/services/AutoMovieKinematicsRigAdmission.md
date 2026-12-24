# src/services/AutoMovieKinematicsRigAdmission.ts#AutoMovieKinematicsRigAdmission.admit

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`admit` calls `admitRig` in `src/internal/staging-reading/`. Everything below it reads the lists of the rig: links, joints, ranges, masses, materials, sites, couplings, maps and loose parts. A name is compared with other names and has no other meaning. The test "no name has a meaning" replaces every id of four rigs by other text and gets the same numbers.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- Order of links and coordinates: depth first with a stack of its own, after `CreateDepthFirstReordering` and `AssignCoordinates` of Drake (`orderRigLinks.ts`, `layRigOut.ts`).
- Mass: no principal moment above the sum of the two others, the rule and the rounding of Drake's `rotational_inertia.cc`. It is decided by a factorization without exchange of rows of half the trace less the inertia (`checkRigMass.ts`). The size of a miss comes from the closed solution of the cubic by Smith, 1961 (`leastPrincipalValue.ts`).
- Outline: `planarRingFailure` of the geometry package names a repeated corner, a missing area or a crossing.
- Closed mesh and closed sheet: every edge lies between two triangles that run along it in opposite directions, and the sum of the signed tetrahedra is above 0 (`checkMesh.ts`, `checkSheetMatter.ts`).
- Matter of a sheet without a thread: the relation between the moduli of an isotropic material, with a contraction from 0 to one half.
- Mass of a loose part: its density times the length, area or volume of its elements (`measureLoose.ts`). A sheet that states its flat shape counts by the flat area.
- Measured border of a ball: the twist axis turned by the closed form of a rotation, its angle and azimuth about the stated pole by the arc tangent, and the greatest angle there linear between the stated rows (`swingReach.ts`).
- Rings of joints, of dependent ranges, of tables and of sheets that lie over each other: strongly connected components by `AutoMovieGeometryDependency.couple`.
- Couplings: interval arithmetic over the ranges.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 1e-6 | contract of a rigid transform | 1 | unit lengths, norms, sums of shares and weights |
| 16 · 2^-52 | Drake `a09e1934`, `rotational_inertia.cc` lines 196-198 | share | sums of products of every size |
| 180 | a turn beyond it has a shorter one | degree | held turns and ranges of a swing |

No limit ends the work.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsRigAdmission.test.ts` admits two bearing chains with ball joints, four bearing chains on two carriers, a sliding base with driven hinges, a hub with six equal legs, 200 random trees of up to 80 links and a chain of 500. It counts subtrees, order of permutations, sums and rows from the declaration alone, and breaks the rules of every list of a rig. A cord, a sheet and a volume are weighed by hand.

Of the 20 tests without loose parts 17 passed in a plain Node process on 2026-12-24. The other three failed because the rig of the digging machine broke a rule. That rig was corrected, and the tests were not run again. The tests of loose parts and of the measured rows of a material were never run.

Each refusal is of a request without a meaning: a ground that a joint moves, a value at a moment in a rig without a clock, a volume bounded by an open surface, one value for a turn that several joints share, and a rigid frame on matter that bends. One more is of a request with a meaning: a ball with a measured border is refused by name until the solve of a pose, the reach, the report and the loose joints read the border.

Repair: read the border in those four, admit the ball, run the file, and correct what fails.

- satisfied: false
