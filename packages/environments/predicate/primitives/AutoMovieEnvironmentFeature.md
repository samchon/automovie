# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.demand

## @evidence .agents/skills/contracts/clauses.md#api-composition

`demand` calls `src/internal/primitives/declareDemand.ts` and `src/internal/primitives/demandModel.ts`. It now accepts only a part use, so a model declaration can no longer lose its demand silently, and every shared size axis is declared as `{ operator: "min", left, right }` for the compiler to evaluate. `src/internal/test/declarationFaults.test.ts` checks the type refusal, both sides being tighter, and the unchanged placements beside the compiler's finding.

`joinRoles` merges `ports`, `sites` and `controls` by role name and lets the demanded fields override the caller's fields for the same role. `Feature.demand composes matching port, site and control roles through a placed part` in `src/internal/test/catalogCoverage.test.ts` states one port, site and control on both sides with differing values and reads that the demanded permission, surface and unit hold, in both directions.

In earlier checks the stricter bound survived both merge orders. The declared port permission, contact surface and control unit reached the placed part.

The caller's mount takes precedence. Unmapped role names stay literal. `joinRoles` filters unset requested fields before merging, so an omitted unit does not erase a stated unit. `joinBounds` keeps independent axes and nests expressions without evaluating either bound. `Feature.demand keeps the other slot's requirements when optional fields are undefined` in `src/internal/test/declarationFaults.test.ts` exercises this distinction. Those observations predate the updated opening, planting and lift callers. `demandModel.ts` used to read `model.slot` even when the whole use was missing. It now passes the missing use back unchanged for the receiving declaration's model diagnosis. The current part and missing-source branches have no joint result with the opening, planting and lift callers on the revised source.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.finish

## @evidence .agents/skills/contracts/clauses.md#api-composition

`finish` calls `src/internal/primitives/declareFinish.ts`, which calls `src/internal/primitives/finishOf.ts`: the colour is kept, `metallic: 0` and `roughness: 1` are filled only without a stated material, and stated fields override them. `Feature.finish retains swatch, material and explicit factors and rejects an invalid share` in `src/internal/test/catalogCoverage.test.ts` varies `color`, `material` and `metallic` through the public function and reads a `metallic` of 2 reported beside a drawn neighbor. `src/internal/primitives/finishOf.test.ts` checks the default rules.

Earlier observations showed that explicit factors survived defaulting. A metallic value of 2 left the neighboring piece drawable and produced a finding on the faulty field.

`src/internal/templates/BUILDING_FLOOR.ts` constructs the exported floor default through this public primitive. `declareEnvironmentBuilding.ts` and `declareEnvironmentPassage.ts` use the same operation for wall and span colors. `Feature.finish keeps the color-only defaults when optional factors are undefined` in `src/internal/test/declarationFaults.test.ts` distinguishes omitted factors from explicit zero. The current building and passage controls still need verification together with those defaults.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.prop

## @evidence .agents/skills/contracts/clauses.md#api-composition

`prop` calls only `src/internal/primitives/createEnvironmentProp.ts`, which keeps the supplied model and copies `placement` and `modelRef` only when stated. The catalog case varies both claims. `Feature.prop replaces supplied geometry without changing the owner or its anchors`, generated in `src/internal/test/catalogCoverage.test.ts`, swaps the required `model` and checks that geometry changes while paths, anchors and `modelRef` stay, matching a fresh compiler.

In the earlier replacement case the prop's geometry changed. Its placement, anchors and model reference stayed the same.

`IAutoMovieEnvironmentObject.prop` remains present even without optional claims. `ENVIRONMENT_KINDS.ts` asks for the supplied object model, and `environmentCopies.ts` keeps a repeated use's key and draw overrides on each occurrence. `src/executable/cases/layoutRelations.test.ts` uses props as supports. The earlier result does not establish the revised support and replacement observations together with `placedFurniture.test.ts` and `placedSupport.test.ts` in Motions on this revision.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.passage

## @evidence .agents/skills/contracts/clauses.md#api-composition

`src/internal/primitives/declareEnvironmentPassage.ts` reads each end through `readAnchor`. A path tuple and a tagged `anchor` both land on the named frame. An `opening` with or without its tag contributes its path and its end name to `fit`. The filter visits `from` before `to`. Two plain ends produce `fit: []` because omitting `fit` would let the compiler fit any endpoint that resolves to an opening. The primitive never looks up the path.

The bridge, ramp or stair form and full width pass through. Each `over` stop retains its anchor, width, landing and radius in order. The primitive maps `clearHeight` to `headroom` and leaves omitted direction, support and intermediate stops to the compiler's two-way, floor and straight-course defaults. Public `Feature.finish` calls `declareFinish.ts` and `finishOf.ts`. A material retains the stated finish and takes the supplied color. Without a material, omitted metallic and roughness values default to 0 and 1. No branch rounds a step count, projects a landing or chooses a route.

In earlier checks both directions carried the stated support. The compiler retained the faults on the corresponding span fields.

`publishes the stated support in both directions of a passage` in `src/executable/cases/layoutPassage.test.ts` asks the public planner to cross each way. The floor load can travel 4 m on the deck. Both `none` and `holds` return `missing-manner` for that load. `goes over the places and in the direction its author states` checks the corner in the compiled sections and a 10 m forward trip. Removing the intermediate point shortens the trip to 8 m. The reverse request returns `disconnected`.

The cases initially passed at runtime despite two type errors. The fixture reader excluded route errors and the test required a full compiler where the fixture supplies just the environment reader and model. The cases now read the route result directly and request only the environment API. Earlier runtime checks passed for both cases, including warnings, and for changes to direction, support, intermediate stops, headroom and finish.

`src/executable/cases/compileEnvironment.ts` supplies the connection to `Layout.create` and `AutoMovieCompiler.environment.compile`. Geometry's `src/internal/environment-runtime/layPassage.ts` builds the sections read by `environment.routeGraph`. `environment.linkRoute` calls `planLinkRoute.ts` for each load. Verification of the corrected types, the full passage suite and the consuming `Site.passage` on the reviewed revision remains open.

Earlier cases in `layoutPassage.test.ts` passed for support, fitted and plain landings, oblique approach, slope, step count and course. The planner retained the forward detour and rejected the reverse trip.

Those results do not establish the remaining section through a moving blocker at each approach. Environments still needs public route results for the fitted end in each promised state, including refusal when closed and continued use of a separate crossing.

The previous `layPassage.ts` compared the fitted span with the named clear anchors but published the deck dimensions on the portal. A narrower or shut leaf could therefore leave the authored width on the route. Geometry's revised `layPassage.ts` measures each opening relative to the layout frame, keeps the deck centered on the authored path and limits its portal by the available span, fixture width and height. `fitSection` limits the first and last sections in turn, so both openings constrain a one-section span. `installEnvironment.ts` applies the installed leaf's sampled clearance at each fitted end. The builder still forwards literal path segments and the explicit fit list. For each fitted end, read `environment.routeGraph` after compilation and use `environment.pose` with the leaf placement path and joint state before calling `environment.linkRoute` on the returned snapshot. Compare the same load at rest, partly open and shut, from each permitted approach. The earlier `layoutPassage.test.ts` observations exclude these state changes.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.model

## @evidence .agents/skills/contracts/clauses.md#api-composition

`model` calls only `src/internal/primitives/declareEnvironmentModel.ts`, which adds `type: "object"`. `src/executable/cases/layoutModel.test.ts` checks shared models, authored anchors, turned spaces and reported faults, and the catalog case varies the optional facts. `Feature.model replaces supplied geometry without changing the owner or its anchors` in `src/internal/test/catalogCoverage.test.ts` now swaps the required `model` under one anchored entry and compares shapes, solids, paths and anchors.

`a prepared shot follows layout north and the model viewing distance independently` in `src/executable/cases/layoutCreate.test.ts` exercises the camera check through `compiler.film.prepare`. A camera 2 m from the box gives no finding at a limit of 2 m and one at `environment/screen/minimumViewingDistance` at 2.01 m. The picture and sun remain available.

In the earlier camera case a 2 m viewing limit admitted the shot. Raising it to 2.01 m produced a finding without losing the picture.

Authored anchor frames, support space, moving grounds, ways, prop settings and the viewing limit remain on the object. `ENVIRONMENT_KINDS.ts` combines model sites with the supplied anchors and delegates placement to `environmentObject.ts`. `src/executable/cases/modelWays.test.ts` concerns passage on a moving model. The earlier geometry replacement and camera observations do not verify the present way and load checks or the Motions consumer in `packages/motions/src/executable/cases/staged/places/modelWays.test.ts` on one revision.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.terrain

## @evidence .agents/skills/contracts/clauses.md#api-composition

`terrain` calls only `src/internal/primitives/declareEnvironmentTerrain.ts`, which adds `type: "terrain"` and computes nothing. The catalog case varies the features, and `src/executable/cases/movedDeclarations.test.ts` passes a width of -1 through to one finding. `Feature.terrain carries width, depth, relief, finish and refinement tolerance` in `src/internal/test/catalogCoverage.test.ts` now varies each required field and checks shapes, solids or materials.

Earlier terrain checks distinguished shape changes from material changes. A width of -1 yielded one finding.

The public `Site.terrain` caller passes relief, tolerance and extent to this primitive. Pads, paths, streams, water, regions, holes, plantings, amenities, borders and hollow paths stay on the declaration. Geometry's `ENVIRONMENT_KINDS.ts` discovers finishes and planting sources and calls `environmentTerrain.ts`. The catalog varies these collections independently. The changed planting source path and the consumers `placedSupport.test.ts` and `placedTerrain.test.ts` in Motions have no recorded result together on this revision.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.tree

## @evidence .agents/skills/contracts/clauses.md#api-composition

`tree` calls `src/internal/primitives/declareTreeSpecies.ts`, which now demands the port `base` through the public `AutoMovieEnvironmentFeature.demand` for a part use only and passes a declaration or reference unchanged, standing on its own origin. `Feature.tree uses a part base and preserves independent model sources` in `src/internal/test/catalogCoverage.test.ts` checks planted copies, a part without `base` reported, and equal results for an inline model and its reference.

In earlier planting cases the inline and referenced models produced the same planting. A supplied part missing its base port produced a finding.

`id`, `trunk`, `footing`, `weight` and `scale` belong to the species. Only `stature`, `heights` and `trunks` come from `varied`, whose presence requests turning. `Feature.tree takes only dimensions from a reused species size profile` in `src/internal/test/catalogCoverage.test.ts` distinguishes them. A null or omitted model could stop `declareTreeSpecies.ts` at the part test. It now remains on the species without a mount demand. Geometry's `ENVIRONMENT_KINDS.ts` records the planting and species for model lookup in `environmentInput.ts`. The existing missing-port case supplies a model and cannot establish that diagnosis.

- satisfied: false
