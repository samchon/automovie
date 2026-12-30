# src/primitives/AutoMovieEnvironmentBuilding.ts#AutoMovieEnvironmentBuilding.building

## @evidence .agents/skills/contracts/clauses.md#api-composition

`src/internal/primitives/declareBuilding.ts` copies the building options and tags the declaration. It retains each level's id, elevation, height, open ceiling choice, slab releases, rooms, edges and walls. Wall and slab thickness, finishes, stairs and roofs stay on the building. Each opening retains its wall reference, position, sill and outline. A void stays empty. A model fill retains its aperture, joint names and values on that occurrence.

`src/internal/primitives/shareModels.ts` creates a table for this call. The first inline definition owns its id across levels. `sameContent.ts` compares plain records and ordered lists, ignoring the outer model location and unset record fields. Only an identical definition becomes a reference with the later location. Part uses and references bypass the table. Conflicting definitions keep both sources for diagnosis. The table never chooses a frame, measures a part or merges the openings.

`building` calls only its own helper `src/internal/primitives/declareBuilding.ts`, which adds `type: "building"` and shares model definitions across the storeys through `src/internal/primitives/shareModels.ts`. The primitive keeps voids, part uses and conflicting definitions unchanged. `Building.building keeps both occurrences of one supplied model` in `src/internal/test/declarationFaults.test.ts` compares reuse with explicit references, conflicts and a fresh session. It computes no wall, slab or roof geometry, picks no default and calls no other builder. `src/primitives/AutoMovieEnvironmentBuilding.test.ts` passes levels, walls, named edges, openings and roofs through it, and the catalog case varies `floor`, `roofs` and `stairs`. The case `Building.building changes only the requested thickness or finish` in `src/internal/test/catalogCoverage.test.ts` now varies `wallThickness`, `slabThickness` and `finish` and checks that each changes only the solids or only the materials.

Config previously rejected calls outside the permitted declaration layers. The inventory and layer checks subsequently passed. Earlier checks also passed for model reuse and conflict, openings, storeys and roofs.

In earlier checks, both openings kept their own placements when they shared a model. Changing the second definition under the same id still produced a duplicate finding.

The old direct path skipped a cut limit for a supplied part. `packages/geometry/src/internal/environment-runtime/bindOpeningSizes.ts` now combines the current opening and slot limits before resolving the model. `editing a cut after assembly keeps the frame and routes only through open doors` in `src/primitives/AutoMovieEnvironmentBuilding.test.ts` widens a 0.75 m cut to 1 m after assembly. The 1 m frame keeps its bounds. An open leaf admits a 0.75 m cart and refuses one 0.875 m wide. Closing the leaf blocks both. The neighboring unfilled arch stays traversable even when the narrower cut produces a finding.

Earlier checks covered a supplied part, the edited cut and the public planner cases in `src/internal/test/relations.test.ts`. The full slot demand, thickness, finish, shared models and both named-edge cases passed at that stage.

An earlier case passed while restoring the wider cut and opened the leaf together. That could hide a stale width after opening the narrower cut. The revised case holds the cut fixed while opening the door. Through `AutoMovieCompiler.environment.compile`, Geometry's `readEnvironmentSource.ts` uses the building selector in `ENVIRONMENT_KINDS.ts` before model lookup. `environmentBuilding.ts` intersects the cut with the passage left by the leaf. The case reads the profile with `spaceLayers`, checks the 0.75 m and 0.86 m sections with `routeGraph` and sends a 0.8125 m load through `linkRoute` to distinguish them.

In the earlier fixed-cut case, only the wider opening admitted the 0.8125 m load. The arch stayed open at both cuts and both leaf positions. The named edge, storey, roof and view cases also passed at that stage.

In `src/internal/test/declarationFaults.test.ts` the old reuse check could count two names at one position and accept an unrelated duplicate. The revised case requires two frames 3 m apart, a duplicate on the second model id, and the same placements as an explicit reference. The slot case checks which bound Geometry reports when both the cut and the caller refuse the frame.

An opening tagged as a model with no model source reached the `in` operator in `shareModels` and could stop declaration of the following level. `declareBuilding.ts` now passes that opening through before sharing. The missing source finding and retention of independent openings remain unverified, as do the revised reuse and slot cases. Independent review and the full building and consumer checks are still due.

The earlier omitted-source guard still let a null model reach the `in` operator and stop declaration of the second opening. `shareModels.ts` now returns either missing source before lookup or registration. `declareBuilding.ts` retains the original opening when the returned source is identical, so neither a null nor an omitted model becomes a void or claims an id. The public case `missing object and opening models keep the other object, the room and the independent opening` in `packages/compiler/src/AutoMovieCompilerEnvironment.test.ts` supplies the raw declaration directly. It expects `Missing placed model.` at the west fill and identical east frames and bounds for omission, null and an absent part. It does not exercise this builder.

`reads a repeated doorway and its floor across shots without changing the other copy` in `src/internal/test/relations.test.ts` uses this primitive inside a repeated child. It compares the two east links, the leaf tip, solids and drawing with the near wing shut, the far wing unchanged and the near west opening still usable. No run combines those observations with the faulty source through this primitive on the current revision.

- satisfied: false
