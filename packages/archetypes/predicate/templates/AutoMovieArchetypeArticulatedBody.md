# src/templates/AutoMovieArchetypeArticulatedBody.ts#AutoMovieArchetypeArticulatedBody.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeArticulatedBody.part` delegates once to `src/internal/templates/articulated-body/declareArticulatedBody.ts#declareArticulatedBody`. The helper imports only `@automovie/interface`, public `AutoMovieArchetypePart` and public `AutoMovieArchetypeChain`. For the spine, each named sub-chain and each left/right limb pair it constructs a public chain arm on an internal socket carrier, mounts the resulting assembly at the authored body port, mirrors the right limb occurrence across X, forwards link-published maps and control names, and records conflicts as explicit variants. Cages, webs, covers, wearer surface and wearer rings are copied unchanged when stated.

No joint angle, limb length, chain pose, skin surface, ring position or symmetry map is solved or inferred. The compiler and geometry owners bind chains, mirror the right occurrence, resolve controls and sites, build skin surfaces from cages and webs and evaluate wearer rings and mass. `src/templates/articulatedBody.test.ts` checks sub-chains, mirrored limb pair ports, controls, published sites, chain fault reporting and a missing mount finding; the cases are written but not run in this revision.
