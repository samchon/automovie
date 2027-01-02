# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.placement

## @evidence .agents/skills/contracts/clauses.md#api-composition

`placement` calls only `src/internal/primitives/declareSpacePlacement.ts`. It declares the authored name, frame and optional location and turns the source into a use through `asPartUse.ts`. A bare part, a part reference and a use therefore reach the compiler in one form, and an existing use keeps all its fields.

The frame is the author's own, in the space's axes and metres. The helper neither offsets nor rounds it. The literal name identifies the occurrence, so renaming the part's definition changes no path and moving one occurrence leaves the frames of the others.

`resolvePartSpace.ts` in Geometry reports a repeated or empty placement name at `name`. `bindPartSpace.ts` in the compiler reports an absent source at `places[i].use.part` and an unknown reference at the same use.

The verdict needs only this mapping and its two readers, both traced.

- satisfied: true

# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.opening

## @evidence .agents/skills/contracts/clauses.md#api-composition

`opening` calls only `src/internal/primitives/declareSpaceOpening.ts`. The author names the target path, the part, its mount port, the governing controls and the passage site. A stated `cut` passes as it is. Otherwise the authored width and height become a declared rectangle whose vertices the compiler makes. The helper adds no fill and measures no wall.

One installation fills one opening. `layOwn` in Geometry's `resolvePartSpace.ts` keeps the first installation at a path and reports a later one as `duplicate`. `layPartSpace.ts` reports a path without a building opening, and gives a `conflict` when the layout's opening already holds a model. A refused cut removes that opening, so it cannot remain as a passable void.

The supplied part keeps its size. `resolvePartSpace.ts` fits it by the named mount and reports what does not fit. The named controls decide which joints open the fixture, and `installEnvironment.ts` reads the pose of that occurrence. Closing one installation therefore blocks its own links only. A missing or null part is reported at `openings[i].use.part` by `bindPartSpace.ts`, and the other installations bind.

`keeps a bad signed cut out of the wall and preserves a neighboring doorway` covers a faulty cut.

Each promise is established above at its source.

- satisfied: true

# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.terrain

## @evidence .agents/skills/contracts/clauses.md#api-composition

`terrain` calls `src/internal/primitives/declareTerrainSpace.ts`. The ground is one entry made by public `Feature.terrain`, followed by the caller's entries in their order. Seed, frame, axes and choices go to the layout, placements and child spaces to public `Space.compose`, and the location to the space and the terrain entry. Each optional field is omitted when the author omits it.

Two names have defaults. The terrain entry is `terrain`, and the layout id is the space id followed by `-layout`. Both can be stated and neither depends on what kind of ground it is. No height, slope or position is computed.

The frame belongs to the layout, so the ground and its entries turn together while direct placements keep their own frames. A condition on an entry is tested against the layout's choices in `readEnvironmentSource.ts` before its id is registered. Two exclusive entries may share an id, and an unknown axis is reported on its entry alone. A second active entry with the terrain's id is reported as `duplicate` and left out, and the first stays.

`Ground.compose` uses this function for its whole declaration.

The behavior is decided by the helper and the two compiler readers.

- satisfied: true

# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.passage

## @evidence .agents/skills/contracts/clauses.md#api-composition

`passage` calls `src/internal/primitives/declarePassageSpace.ts`. The caller's approach entries come first. Each named passage then becomes one `connect` entry with its id, condition and location, whose content public `Feature.passage` declares. Public `Space.compose` receives the layout, placements, installations and child spaces. Seed, frame, axes and choices reach the layout only when stated.

The builder names ends and never looks them up, so a forward reference stays valid and an unknown end stays for the compiler. It adds no installation and does not widen a crossing for a load. The installed leaf comes from `openings`, while `passages[].passage.from` and `to` name the anchors where the span lands.

`fit` in Geometry's `installEnvironment.ts` matches a fitted end to the installation at the same full path. `section` measures the free region that the posed leaf leaves, and `narrow` applies it to the portal and the terminal section. An end without width makes `isAvailable` false for that link. `planLinkRoute.ts` then refuses that crossing at the closed end and still considers every link of the other passages. An end that names no anchor is reported at its own entry, and the other entries continue.

`Site.passage carries the public finish and direction through the fitted span` varies both options.

- satisfied: true

