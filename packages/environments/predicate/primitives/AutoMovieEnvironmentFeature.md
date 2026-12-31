# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.demand

## @evidence .agents/skills/contracts/clauses.md#api-composition

`demand` calls `src/internal/primitives/declareDemand.ts`, which passes the use and the demand to `demandModel.ts`. The result is the caller's use with a `slot.demand`. The part, its draw, scale, bindings and copies are not touched, so no object is substituted or resized.

`demandModel.ts` keeps the caller's mount and adds the place's only where none is stated. `joinRoles` merges ports, sites and controls by role name. A field that the place states holds, and an undefined one does not erase the caller's. `joinBounds` never compares two limits. Where both sides limit one axis it declares `{ operator: "min", left, right }`, which keeps both authored values for the compiler to evaluate. A limit stated by one side passes as it is.

A missing use is returned unchanged, so the declaration that receives it owns the finding. The input type accepts only a part use, which keeps a model declaration from losing a demand silently. No role name, room or product selects a branch.

`Feature.demand composes matching port, site and control roles through a placed part` in `src/internal/test/catalogCoverage.test.ts` varies all three roles in both directions. `Feature.demand keeps the other slot's requirements when optional fields are undefined` and the bounds cases in `src/internal/test/declarationFaults.test.ts` distinguish an omitted field and the tighter limit on either side.

The merge and its receivers are established from source. A joint run of those cases with the opening, planting and lift callers, independent review and CI remain to be done on this revision.

- satisfied: true

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.finish

## @evidence .agents/skills/contracts/clauses.md#api-composition

`finish` calls `src/internal/primitives/declareFinish.ts` and through it `finishOf.ts`. The author supplies the color and any other field of the public finish. With a stated material the other fields pass unchanged and the material supplies whatever is absent. Without one, omitted factors become `metallic: 0` and `roughness: 1`. An explicit zero is kept because only undefined selects the default.

That default depends on whether a material was stated and on nothing else. The material's name, the room, the era and the product never enter it. A factor outside its range passes through, and the compiler reports it at the finish field while the drawing of the other pieces continues.

`declareEnvironmentBuilding.ts`, `declareEnvironmentPassage.ts` and `BUILDING_FLOOR.ts` use this same operation, so a wall, a span and the default floor follow one rule.

`Feature.finish retains swatch, material and explicit factors and rejects an invalid share` in `src/internal/test/catalogCoverage.test.ts` varies the color, material and factors. `Feature.finish keeps the color-only defaults when optional factors are undefined` in `src/internal/test/declarationFaults.test.ts` separates omission from zero, and `src/internal/primitives/finishOf.test.ts` checks the rule directly.

This answer is read from the source of the rule and its three users. These cases, independent review and CI are separate obligations that nothing on this revision has met yet.

- satisfied: true

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.prop

## @evidence .agents/skills/contracts/clauses.md#api-composition

`prop` calls only `src/internal/primitives/createEnvironmentProp.ts`. It puts the supplied model on an object declaration and copies `placement` and `modelRef` into its prop record when they are stated. The record exists without them, which marks the object as a prop and claims nothing further.

The author chooses the model, and every dimension, joint and site comes from it. The builder invents no size, support or finish and holds no draw, default or branch on a name. Placement stays with the entry that carries the object, so one prop can stand at several entries under their own ids.

Geometry's `ENVIRONMENT_KINDS.ts` requests the object's model and `environmentObject.ts` places it. `environmentInput.ts` reports a missing model for that object alone. The key and draw of a repeated use belong to the occurrence in `environmentCopies.ts`, so replacing the model of one entry leaves the others.

`Feature.prop replaces supplied geometry without changing the owner or its anchors` in `src/internal/test/catalogCoverage.test.ts` swaps the model and compares paths, anchors and `modelRef`, and the catalog case varies both claims. `src/executable/cases/layoutRelations.test.ts` uses props as supports.

Source shows that each option reaches its public field and compiler reader. The cases above, the Motions consumers `placedFurniture.test.ts` and `placedSupport.test.ts`, independent review and CI still have to confirm it on this revision.

- satisfied: true

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.passage

## @evidence .agents/skills/contracts/clauses.md#api-composition

`src/internal/primitives/declareEnvironmentPassage.ts` maps the two ends to anchor paths through `readAnchor`. A tuple or `{ anchor }` lands on the named frame. An `{ opening }` contributes its path and also its end name in `fit`. Two plain ends give `fit: []`, because omitting the list would let the compiler fit an end that happens to be an opening. The form, intermediate stops, width, direction and support pass unchanged and `clearHeight` becomes `headroom`. Public `Feature.finish` makes the finish. No path is resolved, no step counted and no length measured here.

Geometry's `layPassage.ts` lays the course through the named stops and limits each fitted end by the measured opening. `fitSection` narrows the first and last sections, so both ends constrain a span of one section. `installEnvironment.ts` narrows a fitted end again by the free section that the posed leaf leaves. Its `isAvailable` excludes a link whose control is closed or whose end has no width, and `planLinkRoute.ts` skips exactly those links. A load is compared with the section that remains, and a separate passage keeps its own links.

An unknown end becomes one finding at `content.from` or `content.to` in `environmentLayout.ts`, and the other entries continue. The builder also returns a null or omitted end unchanged, through both the `fit` filter and `readAnchor`.

Geometry keeps the other entries beside such an end. `passageEnds.ts` tells every missing end of one passage at its own field. `hasEntryCycle` in `environmentElementResults.ts` and `installEnvironment.ts` pass over an end that is not there, and so does `supports` in `layPartSpace.ts` when a building with an installed leaf stands on the passage. The rule is the same in the outermost layout and in the layout of a space.

`src/executable/cases/layoutPassage.test.ts` covers support in both directions, fitted and plain landings, oblique approach, slope, step count, a detour and one-way travel. In `src/internal/test/missingSources.test.ts`, `Feature.passage reports a missing end and keeps the other passage in the outermost layout` and its twin `in the layout of a space` remove the start, the finish and both. `Feature.passage narrows a fitted end by the posed leaf` in `src/internal/test/controlIsolation.test.ts` poses the leaf shut, partly open and open.

Both missing-end cases passed locally for either end and both together, including ordered findings and undo. The posed-leaf case passed for closed, partly open and open states. Full suites, independent review and CI remain open.

- satisfied: true

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.model

## @evidence .agents/skills/contracts/clauses.md#api-composition

`model` calls only `src/internal/primitives/declareEnvironmentModel.ts`, which adds `type: "object"` to the caller's fields. Anchor frames, support spaces, moving grounds, ways, prop settings and the minimum viewing distance are all authored on the object. No field is defaulted, reordered or computed.

`ENVIRONMENT_KINDS.ts` in Geometry combines the model's sites with the stated anchors and gives the object to `environmentObject.ts`, which refuses a repeated ground or way under one name. The entry owns the object's place. Its rooms and the ways through it are published under their own paths, apart from the body that moves.

A missing model reaches `environmentInput.ts`, which reports that use and keeps the remaining entries. The viewing limit is checked by the film session against the camera and never moves the object.

`src/executable/cases/layoutModel.test.ts` covers shared models, anchors, turned spaces and faults. `src/executable/cases/modelWays.test.ts` covers passage on a moving model. `Feature.model replaces supplied geometry without changing the owner or its anchors` in `src/internal/test/catalogCoverage.test.ts` swaps the model, and `a prepared shot follows layout north and the model viewing distance independently` in `src/executable/cases/layoutCreate.test.ts` tests the limit on both sides.

One added tag leaves nothing in this package to verify beyond the field mapping, which the source shows. The compiled cases, the Motions case `modelWays.test.ts`, independent review and CI remain open for this revision.

- satisfied: true

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.terrain

## @evidence .agents/skills/contracts/clauses.md#api-composition

`terrain` calls only `src/internal/primitives/declareEnvironmentTerrain.ts`, which adds `type: "terrain"`. Width, depth, relief, refinement tolerance, finish, pads, paths, streams, water, regions, holes, plantings, amenities and borders stay as the author stated them.

The builder computes no height, slope, patch or planting position. Its only constant is the tag. Each named feature keeps its id, and Geometry's `terrainPatches.ts` publishes ground patches and refuses a repeated or empty feature id. `terrainPlantings.ts` does the same for planting names and draws positions from the layout's seed, so this package holds no random draw.

A nonpositive width, depth or tolerance passes through, and `terrainPatches.ts` refuses it. The layout reports that finding on the terrain's entry and keeps the others. `Site.terrain` and `Ground.compose` both reach the ground through this primitive.

`Feature.terrain carries width, depth, relief, finish and refinement tolerance` in `src/internal/test/catalogCoverage.test.ts` varies each required field, the catalog case varies the features, and `src/executable/cases/movedDeclarations.test.ts` passes a width of -1.

The mapping is complete by inspection of its single spread. Those cases, the Motions consumers `placedSupport.test.ts` and `placedTerrain.test.ts`, independent review and CI have not confirmed this revision.

- satisfied: true

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.tree

## @evidence .agents/skills/contracts/clauses.md#api-composition

`tree` calls `src/internal/primitives/declareTreeSpecies.ts`. The id, trunk, footing, weight and scale stay with the species. When `varied` is present, its stature, heights and trunks reach the species and `turn` becomes true. Its other fields are not read, so reusing one species as a size profile never copies that species' identity.

A supplied part must publish the port `base`, demanded through public `Feature.demand`. The name is a published convention of planting and does not depend on the species. A model declaration or reference passes unchanged and stands on its own origin. The caller's object is kept in every case.

The builder draws nothing. The compiler draws heights and turns from the layout's seed for each plant in `terrainPlantings.ts`. A null or omitted model stays on the species without a demand, and `environmentInput.ts` reports it while other species keep their plants. A part without `base` is reported by the part compiler against the same demand.

`Feature.tree uses a part base and preserves independent model sources` and `Feature.tree takes only dimensions from a reused species size profile` in `src/internal/test/catalogCoverage.test.ts` cover the port, both source forms and the size profile. `Feature.tree reports a missing model and plants the other species in its stead` in `src/internal/test/missingSources.test.ts` covers a null and an omitted model.

The verdict comes from the traced fields and their reader. The suites, independent review and CI have not run on this revision.

- satisfied: true
