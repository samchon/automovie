# src/templates/mechanisms/AutoMovieArchetypeVesselHull.ts#AutoMovieArchetypeVesselHull.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeVesselHull.part` delegates once to `src/internal/templates/vessel-hull/declareVesselHull.ts#declareVesselHull`. The helper imports only `@automovie/interface`, public `AutoMovieArchetypePart` (`src/primitives/assembly/AutoMovieArchetypePart.ts`) and public `AutoMovieArchetypeCoupling` (`src/primitives/physics/AutoMovieArchetypeCoupling.ts`); it calls no other builder's private helper, template or legacy model. It mounts the hull body, moving control surfaces and fixed or moving propulsion entries with merged slot demand, builds fixed joins or hinge/slide axes through the public part primitive, wires `follows` relations through `AutoMovieArchetypeCoupling.follow` or `.stroke` with `drive: "follower"`, forwards `deckSites`, `cabinSites`, `mooringPorts` and `tetherPorts` as `AutoMovieArchetypePart.ref` entries on the body, and appends caller rig couplings unchanged. Key collisions in `uses`, `joins`, `ports`, `sites`, `controls` or `bands` are preserved through typed conflict-variant helpers (`addUse`, `addJoin`, `addRef`, `addControl`, `addBand`), invalid `range: "endless"` on a slide axis passes unchanged without casting, and absent optional fields and maps are omitted.

No hull profile, control angle, propeller speed, sail area, oar travel, draft, buoyancy or clearance is evaluated locally. The compiler, geometry and physics owners bind frames, check conflicts, compute motion and drag, ground the hull, and evaluate masses and findings.

- satisfied: true
