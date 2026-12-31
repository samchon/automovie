# src/templates/mechanisms/AutoMovieArchetypeEnclosure.ts#AutoMovieArchetypeEnclosure.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeEnclosure.part` delegates once to `src/internal/templates/enclosure/declareEnclosurePart.ts#declareEnclosurePart`. The helper imports only `@automovie/interface`, public `AutoMovieArchetypePart` (`src/primitives/assembly/AutoMovieArchetypePart.ts`) and public `AutoMovieArchetypeContact` (`src/primitives/physics/AutoMovieArchetypeContact.ts`); it calls no other builder's private helper, template or legacy model. It mounts each leaf and each exterior/interior hardware pair with merged slot demand, creates fixed joins or hinge/slide axes through the public part primitive, forwards published names as `AutoMovieArchetypePart.ref` references, and builds an internal `frame` child carrying the `clear` aperture site from `AutoMovieArchetypeContact.of` (`src/internal/primitives/contact/declareContactOf.ts`). Key collisions in `uses`, `joins`, `ports`, `sites`, `controls` or `bands` are preserved through typed conflict-variant helpers (`addUse`, `addJoin`, `addRef`, `addControl`, `addBand`). Latch and deadbolt couplings, narrowed via `isCouplingArray`, are appended to `rig.couplings` unchanged without overwriting other `publish.rig` fields; invalid `range: "endless"` on a slide axis passes unchanged without casting; absent optional maps and fields are omitted.

No angle, slide distance, clearance, latch state, deadbolt state or aperture size is calculated locally. The compiler, geometry and physics owners bind slots, align port frames, solve joint travel, check couplings and conflicts, resolve the aperture site and compute mass and findings.

- satisfied: true
