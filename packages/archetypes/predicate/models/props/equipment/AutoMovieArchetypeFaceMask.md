# src/models/props/equipment/AutoMovieArchetypeFaceMask.ts#AutoMovieArchetypeFaceMask.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A pleated or cloth mask is a lofted shell and a respirator a cup, each with a nose wire and two ear loops fast to the shell. Given its cloth, the shell hangs from its loops and bridge. The loops in `face-mask/createFaceMaskArchetype.ts` are stiff rods with an invented density of 0.3, so no ear can stretch them. An elastic cord replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The nose wire, the pleats and a cup's loops end where the compiler's casts meet the shell, so no place on it is worked out here. The wire's lean and thickness and the heights of loops and pleats are authored numbers of `face-mask/createFaceMaskArchetype.ts` that no parameter reaches; each becomes an input with a default. The one constraint compares two stated thicknesses of the same sheet. That comparison is particular to this mask and leaves once the compiler checks that parts at rest lie clear of one another.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Every kind is built in two sizes, is open toward the face and holds its wire and its loops to the shell. Both loops reach back by the stated length and the pleats lie on the front. A mask as flat as its cloth is thick and one without mass are refused. These tests have not run since the source changed.

- satisfied: false
