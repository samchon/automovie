# src/primitives/physics/AutoMovieArchetypeFit.ts#AutoMovieArchetypeFit.pair

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`pair` delegates to `src/internal/primitives/fit/declareFitPair.ts#declareFitPair`, returning `pilot` and `bore` fit records carrying the same authored `spec`, symbolic `pilot` and `bore` radii, unchanged `clearance` interval and opposite `"pilot"`/`"bore"` roles. It computes no clearance or radius and repairs no interval; `packages/geometry` binds both sides and checks clearance and conflicting roles, with findings from the compiler. The public file imports only `@automovie/interface` and its own fit helper. `src/primitives/physics/fit.test.ts#fit pair passes with either part as from and reports clearance and role findings` and `src/primitives/physics/fit.test.ts#fit pair follows draw dimensions for both radii` check valid, reversed, radius, clearance and role cases.

- satisfied: true
