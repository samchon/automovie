# src/primitives/AutoMovieEnvironmentBuilding.ts#AutoMovieEnvironmentBuilding.building

## @evidence .agents/skills/contracts/clauses.md#api-composition

`building` calls only `src/internal/primitives/declareBuilding.ts`, which returns the caller's fields with `type: "building"`. The author therefore states every elevation, height, thickness, wall, edge, finish, stair, roof and slab release directly on public fields. The builder has no default, branch, draw or arithmetic and calls no other builder.

Rooms are named by the level's own rows and each opening names the wall between them. Its single `fill` is either a void or a supplied model with its aperture, joint names and values, so an opening cannot carry two fills and a void stays empty. `environmentBuilding.ts` in `packages/geometry/src/internal/environment-runtime` refuses a second room or opening under one id. In the same folder `bindOpeningSizes.ts` combines the cut with the caller's slot limits before the model is resolved, so an edited cut changes the limit without resizing the supplied part.

Control of one leaf stays with its opening. `bindRoutes` in Geometry's `installEnvironment.ts` reads the pose of the addressed fixture and excludes only the links of that connector or fitted end while it is shut. Links through another opening keep their own availability.

A model written again in the same building passes through as stated. `publish` in `packages/compiler/src/internal/records/inputs/snapshotRoot.ts` takes an equal later definition as the first one and ignores its source position. A different definition under the same id leaves the first standing and gives a `duplicate` finding with both positions. Each entry has its own scope, so two buildings never collide. A null or omitted fill model also passes through. Geometry's `environmentInput.ts` reports `Missing placed model.` for that use and continues with the others.

`src/primitives/AutoMovieEnvironmentBuilding.test.ts` covers levels, walls, named edges, openings, roofs and a cut edited after assembly. `Building.building changes only the requested thickness or finish` in `src/internal/test/catalogCoverage.test.ts` separates the solids from the materials. `Building.building keeps both occurrences of one supplied model` in `src/internal/test/declarationFaults.test.ts` compares reuse, references and a conflict. `two occurrences of one model stay separate in two buildings` in the same file edits one of two buildings that state one model. `Building.building reports a missing fill and keeps the window beside it` in `src/internal/test/missingSources.test.ts` removes and restores one fill.

The verdict rests on the source traced above. None of these cases has run since the compiler took over repeated definitions, and neither independent review nor CI has covered this revision.

- satisfied: true
