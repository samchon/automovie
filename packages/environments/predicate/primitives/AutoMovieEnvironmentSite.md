# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.placement

## @evidence .agents/skills/contracts/clauses.md#api-composition

`placement` calls only `src/internal/primitives/declareSpacePlacement.ts`. It declares the authored name, frame and optional location and turns the source into a use through `asPartUse.ts`. A bare part, a part reference and a use therefore reach the compiler in one form, and an existing use keeps all its fields.

The frame is the author's own, in the space's axes and metres. The helper neither offsets nor rounds it. The literal name identifies the occurrence, so renaming the part's definition changes no path and moving one occurrence leaves the frames of the others.

`resolvePartSpace.ts` in Geometry reports a repeated or empty placement name at `name`. `bindPartSpace.ts` in the compiler reports an absent source at `places[i].use.part` and an unknown reference at the same use. In both cases it keeps the authored index and binds the siblings.

`Site.placement and Space.compose distinguish a renamed definition from a moved occurrence` in `src/internal/test/editedSpaces.test.ts` compiles every source form, moves and renames an occurrence and reads a missing reference beside a sibling. The catalog case varies `location`. `Site.placement reports a missing part and keeps its siblings` in `src/internal/test/missingSources.test.ts` compares the sibling's frame while the part is absent and after its return, also `in a nested room`.

The verdict needs only this mapping and its two readers, both traced. A run of the suites, independent review and CI remain.

- satisfied: true

# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.opening

## @evidence .agents/skills/contracts/clauses.md#api-composition

`opening` calls only `src/internal/primitives/declareSpaceOpening.ts`. The author names the target path, the part, its mount port, the governing controls and the passage site. A stated `cut` passes as it is. Otherwise the authored width and height become a declared rectangle whose vertices the compiler makes. The helper adds no fill and measures no wall.

One installation fills one opening. `layOwn` in Geometry's `resolvePartSpace.ts` keeps the first installation at a path and reports a later one as `duplicate`. `layPartSpace.ts` reports a path without a building opening, and gives a `conflict` when the layout's opening already holds a model. A refused cut removes that opening, so it cannot remain as a passable void.

The supplied part keeps its size. `resolvePartSpace.ts` fits it by the named mount and reports what does not fit. The named controls decide which joints open the fixture, and `installEnvironment.ts` reads the pose of that occurrence. Closing one installation therefore blocks its own links only. A missing or null part is reported at `openings[i].use.part` by `bindPartSpace.ts`, and the other installations bind.

`Site.opening retargets a supplied door and respects its mount and controls` in `src/internal/test/catalogCoverage.test.ts` covers two paths, both mounts, a control alias, a second joint and missing names. `keeps a bad signed cut out of the wall and preserves a neighboring doorway` covers a faulty cut. `Site.opening leaves a bare void where its part is missing and keeps the other installation` in `src/internal/test/missingSources.test.ts` covers an absent part.

Each promise is established above at its source. The three named cases have not run on this revision, and independent review and CI are outstanding.

- satisfied: true

# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.terrain

## @evidence .agents/skills/contracts/clauses.md#api-composition

`terrain` calls `src/internal/primitives/declareTerrainSpace.ts`. The ground is one entry made by public `Feature.terrain`, followed by the caller's entries in their order. Seed, frame, axes and choices go to the layout, placements and child spaces to public `Space.compose`, and the location to the space and the terrain entry. Each optional field is omitted when the author omits it.

Two names have defaults. The terrain entry is `terrain`, and the layout id is the space id followed by `-layout`. Both can be stated and neither depends on what kind of ground it is. No height, slope or position is computed.

The frame belongs to the layout, so the ground and its entries turn together while direct placements keep their own frames. A condition on an entry is tested against the layout's choices in `readEnvironmentSource.ts` before its id is registered. Two exclusive entries may share an id, and an unknown axis is reported on its entry alone. A second active entry with the terrain's id is reported as `duplicate` and left out, and the first stays.

`Site.terrain keeps the layout identifier and reports a duplicate ground entry` in `src/internal/test/catalogCoverage.test.ts` varies the id and width and reads the duplicate. `Ground.compose` uses this function for its whole declaration. In `src/internal/test/conditionalLayouts.test.ts`, `Site.terrain selects one of two entries with one id and turns the layout alone` and `Site.terrain leaves out an entry of an unknown axis or a repeated id and keeps the others` cover the axes, the frame and both faults.

The behavior is decided by the helper and the two compiler readers. A run of these cases and of the Motions case `nestedSpaces.test.ts`, independent review and CI are outstanding.

- satisfied: true

# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.passage

## @evidence .agents/skills/contracts/clauses.md#api-composition

`passage` calls `src/internal/primitives/declarePassageSpace.ts`. The caller's approach entries come first. Each named passage then becomes one `connect` entry with its id, condition and location, whose content public `Feature.passage` declares. Public `Space.compose` receives the layout, placements, installations and child spaces. Seed, frame, axes and choices reach the layout only when stated.

The builder names ends and never looks them up, so a forward reference stays valid and an unknown end stays for the compiler. It adds no installation and does not widen a crossing for a load. The installed leaf comes from `openings`, while `passages[].passage.from` and `to` name the anchors where the span lands.

`fit` in Geometry's `installEnvironment.ts` matches a fitted end to the installation at the same full path. `section` measures the free region that the posed leaf leaves, and `narrow` applies it to the portal and the terminal section. An end without width makes `isAvailable` false for that link. `planLinkRoute.ts` then refuses that crossing at the closed end and still considers every link of the other passages. An end that names no anchor is reported at its own entry, and the other entries continue.

`Site.passage retains both directed links of each remaining crossing after edits` in `src/internal/test/catalogCoverage.test.ts` faults, removes and reorders one of two crossings. `Site.passage carries the public finish and direction through the fitted span` varies both options. `goes over the places and in the direction its author states` in `src/executable/cases/layoutPassage.test.ts` tests the load's width, height and direction. `Site.passage shuts one crossing by its installed leaf and keeps the other` in `src/internal/test/controlIsolation.test.ts` poses two installed leaves. `Site.passage selects one of two entries with one id and turns the layout alone` in `src/internal/test/conditionalLayouts.test.ts` exchanges two exclusive spans in a turned layout. `Site.passage keeps the independent places when a house with an installed door loses the span under it` in `src/internal/test/missingSources.test.ts` removes an end.

Focused runs passed for the directed crossings, finish, fitted span, installed leaves, conditional spans and missing end under a building. Full suites, independent review and CI remain open.

- satisfied: true
