# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.placement

## @evidence .agents/skills/contracts/clauses.md#api-composition

`placement` calls only `src/internal/primitives/declareSpacePlacement.ts`, which wraps a raw part or part-model reference with `asPartUse`, keeps an existing use and copies `name`, `frame` and `location`. `Site.placement and Space.compose distinguish a renamed definition from a moved occurrence` in `src/internal/test/editedSpaces.test.ts` compiles all source forms to one result, moves and renames the occurrence, and reads a missing reference reported while its sibling stands. The catalog case varies `location`.

In earlier checks bare parts, part uses, references and wrapped references produced the same placement. Moving one occurrence left the other at its original frame.

`src/internal/primitives/asPartUse.ts` could throw on an omitted or null part before the named frame reached the compiler. The helper now places that same value in `use.part` while `declareSpacePlacement.ts` retains the frame, name and location. `packages/compiler/src/internal/session/part-model/bindPartTree.ts` reports `missing` at `root.part` with the reason `The part use has no source.` The space binder in `bindPartSpace.ts` rebases that finding to `places[i].use.part` under the declaring child. It retains the authored index and skips publication of the invalid use. An unknown reference in `editedSpaces.test.ts` reaches a different path. No recorded case compares the sibling's frame and bounds across this fault and restoration.

- satisfied: false

# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.opening

## @evidence .agents/skills/contracts/clauses.md#api-composition

`opening` calls only `src/internal/primitives/declareSpaceOpening.ts`, which passes a stated `cut`, turns `width` and `height` into a declared rectangle and copies `path`, `mount`, `controls`, `passage` and `location`. `Site.opening retargets a supplied door and respects its mount and controls` in `src/internal/test/catalogCoverage.test.ts` covers two paths, the source forms, two mount ports, a control alias that keeps the joint, a second control that governs another joint and changes the fixture's `jointIds`, and a missing control and mount. The catalog case varies the cut inputs, `passage` and `location`.

In earlier installation cases changing the governing control changed the fixture joint ids. The missing control and mount each produced findings.

A missing part could interrupt conversion before the compiler received the neighboring opening. `asPartUse.ts` now preserves the null or undefined part. `declareSpaceOpening.ts` still passes the installation path, mount, controls, passage and cut to the compiler for binding, without creating a second fill. `bindPartSpace.ts` rebases the missing source from the root use to `openings[i].use.part`, independently of the target wall path. `registerPartModelQueries.ts` skips assembly of that use and keeps the binder's finding. `keeps a bad signed cut out of the wall and preserves a neighboring doorway` in `src/internal/test/catalogCoverage.test.ts` checks faulty dimensions. It does not establish the finding or surviving doorway after omitting the part.

- satisfied: false

# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.terrain

## @evidence .agents/skills/contracts/clauses.md#api-composition

`terrain` delegates to `src/internal/primitives/declareTerrainSpace.ts`, which builds one layout from the stated terrain and extra entries. It retains the entry ids and uses public `Feature.terrain` for the ground declaration. The existing catalog variations predate the layout frame, state axes and initial choices. `Site.terrain keeps the layout identifier and reports a duplicate ground entry` in `src/internal/test/catalogCoverage.test.ts` now varies `id` and the terrain width and reads a `terrainId` that collides with an entry reported as a duplicate.

Earlier changes to the terrain width changed the ground. A repeated terrain entry name produced a duplicate finding.

The helper calls public `Feature.terrain` for the first placed entry. Its default entry name is `terrain`. Only the default layout id derives from the space id. `declareTerrainSpace.ts` passes the layout to public `Space.compose`. The seed belongs to the layout and the location reaches both the space and terrain entry. Previously an additional entry could name a choice but the generated layout could not declare it. `ILayoutSpaceBase` now accepts `frame`, `axes` and `choices` for that layout. The compiler selects the entries and applies the layout frame independently of the direct placements. The catalog needs a turned terrain and an alternate entry selected by a literal axis name on the same revision. Additional entries follow the terrain. Placements default to an empty list, while installations and child spaces pass through when supplied. The duplicate-name case checks a different fault from an unresolved planting model. The revised planting and nested layout cases need confirmation with `packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts`.

- satisfied: false

# src/primitives/AutoMovieEnvironmentSite.ts#AutoMovieEnvironmentSite.passage

## @evidence .agents/skills/contracts/clauses.md#api-composition

`src/internal/primitives/declarePassageSpace.ts` declares an environment with the supplied seed and `layoutId`, defaulting the id to the space id followed by `-layout`. It appends one `connect` entry per named passage after the caller's entries. The mapping callback keeps each item's id, source location and `when` condition. The layout now receives `frame`, `axes` and `choices` alongside the seed. Previously `Site.passage` could express neither a conditional named span nor the initial choice for its approach entries. Geometry's `readEnvironmentSource.ts` tests the condition before registering an entry id. The mapping keeps literal ids and leaves forward references and unknown endpoints for the compiler. The public catalog still needs two mutually exclusive spans sharing an id in a rotated layout.

Public `Feature.passage` declares the two anchor paths, explicit fitted ends, form, intermediate stops, width, headroom, direction and support. Its public `Feature.finish` call supplies the face finish. Public `Space.compose` receives the space id and location, layout, placements, opening installations and children. Only an omitted placement list defaults to an empty list. Mounts, controls, child frames and keyed uses remain on the supplied declarations. Environments never installs another fill or widens a crossing for a load. `Site.passage carries the public finish and direction through the fitted span` in `src/internal/test/catalogCoverage.test.ts` varies the finish and direction.

`Site.passage retains both directed links of each remaining crossing after edits` in the same file composes two passages, faults one while the other keeps both links, then removes and reorders them and compares the results with a fresh compiler.

In earlier crossing cases one crossing failed while the other retained both directions. Reordering and removal agreed with a fresh compile.

`goes over the places and in the direction its author states` in `src/executable/cases/layoutPassage.test.ts` passes two terrain entries, a corner and one forward bridge through `Site.passage` and `Layout.create`. The compiler publishes one directed link. A load 1 m wide and 2 m high traverses it. Making only the load wider or taller returns `width` or `headroom` at the declared limit. The reverse request returns `disconnected`. A fresh compile and restoration agree.

Earlier site edits and load checks passed. After the reader type correction, the forward, reverse, width and height requests produced no unexpected warnings. The two-crossing edits and changes to finish and direction also passed at that stage.

`AutoMovieCompiler.environment.compile` reads the child layout through Geometry's `src/internal/environment-runtime/readEnvironmentSpace.ts`. `layPassage.ts` supplies the section points observed through `environment.routeGraph`. The site leaves decisions about the load to `environment.linkRoute`. The corrected types and full site and passage checks still need confirmation on the independently reviewed revision.

The separate two-crossing case in `src/internal/test/catalogCoverage.test.ts` previously accepted any error mentioning the east crossing. It now requires the missing anchor at `space.layout.entries.east.content.from`, no warnings and both opposite links of the west crossing. This case needs execution.

A missing anchor cannot establish the effect of closing an installed leaf. Environments still lacks same-revision evidence for the remaining section and the independent route under that edit.

The `openings` list identifies the installed part, while `passages[].passage.from` and `to` identify the layout anchors. `readEnvironmentSpace.ts` binds the installations. Geometry's `installEnvironment.ts` matches each fitted end to its installation by the full path. It measures the free section through `preparePartOpeningPassage` and limits the terminal sections, including both ends of a single span. The planner excludes zero-width ends without removing independent passages. Pass `environment.pose` the full placement path of the installed occurrence, the state keyed by model joint id and the sample time. Use the returned environment in `environment.linkRoute` for both crossings. The catalog removes or faults an entry. It does not observe a closed east leaf with both west directions still usable.

- satisfied: false
