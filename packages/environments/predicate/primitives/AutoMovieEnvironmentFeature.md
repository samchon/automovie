# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.demand

## @evidence .agents/skills/contracts/clauses.md#api-composition

`demand` calls its own `src/internal/primitives/declareDemand.ts`, which hands the model and the demand to `src/internal/primitives/demandModel.ts`. For a part use, `demandModel` merges ports, sites and controls by role name, with the place's fields over the caller's, and lets the caller's other fields such as `mount` win. The catalog case states one demand through it and varies nothing, since both inputs are required.

Defect 1: `joinBounds` evaluates the size constraint inside the package. When the caller bounds `maxSize.x` at 2 and the place at 1, it returns `Math.min(2, 1)` as one number, and only non-numeric bounds are passed on as `{ operator: "min", left, right }`. The clause forbids evaluating a constraint locally, even by a direct formula. Owner: Environments. Repair: emit the `min` expression for numeric bounds too and let the compiler evaluate it.

Defect 2: `if (!("part" in model)) return model;` returns a model declaration, supplied model or reference source unchanged and drops the whole demand with no finding. Asking a plain model declaration for the port `mount` therefore has no effect and nothing says so. Cause: the signature accepts every model source while only a part use has public names. Owner: Environments. Repair: narrow the accepted source to part uses, or keep the demand where the compiler can report it.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.finish

## @evidence .agents/skills/contracts/clauses.md#api-composition

`finish` calls `src/internal/primitives/declareFinish.ts`, which calls `src/internal/primitives/finishOf.ts`. The colour is kept, `metallic: 0` and `roughness: 1` are filled only when `stated.material` is absent, and stated fields override them. No branch reads a name, room type, era or product. `src/internal/primitives/finishOf.test.ts` asserts those three rules on the helper, and the catalog case varies `stated.roughness` through the public function.

Missing proof: through `AutoMovieEnvironmentFeature.finish`, a public consumer never shows the effect of another `color`, of `stated.material` or of `stated.metallic`, and no faulty colour, metallic or roughness value is passed through it to check the compiler's finding. Cause: `color` is required, so the catalog does not vary it, and the material rules are tested on the private helper only. Owner: Environments tests. Repair: compile a mass painted by this function, vary those fields, and pass one out-of-range value.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.prop

## @evidence .agents/skills/contracts/clauses.md#api-composition

`prop` calls only `src/internal/primitives/createEnvironmentProp.ts`. It returns an object holding the supplied model and a prop record that carries `placement` and `modelRef` only when the caller states them. It substitutes no model, assumes no size and calls no other builder. The catalog case varies `placement` and `modelRef` through it, and `src/executable/cases/layoutRelations.test.ts` places its results as repeated hosts.

Missing proof: the required `model` is never replaced in a controlled pair, so nothing shows that another supplied model changes the drawn object while the entry's identity and prop claims stay. Cause: the catalog varies optional inputs only. Owner: Environments tests. Repair: compile two different supplied models under the same prop claims and compare the drawn object, its anchors and its identity.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.passage

## @evidence .agents/skills/contracts/clauses.md#api-composition

`passage` calls `src/internal/primitives/declareEnvironmentPassage.ts`, which reduces `from` and `to` to anchor paths, lists under `fit` the ends named as openings, renames `clearHeight` to `headroom` and passes `form`, `over`, `direction`, `support` and `width` through. It computes no landing, flight or slope. `src/executable/cases/layoutPassage.test.ts` checks support in both directions, fitted and plain ends, a square and an oblique approach, a stated step count, `over` and `direction`, and findings at faulty fields.

Defect: line 33 builds the finish by calling `finishOf`, which is the whole implementation behind the public primitive `AutoMovieEnvironmentFeature.finish`. The clause rejects calls to another builder's private implementation at any depth. Owner: Environments. Repair: call `AutoMovieEnvironmentFeature.finish({ color: props.color, stated: props.finish })` in that helper and keep the passage cases passing.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.model

## @evidence .agents/skills/contracts/clauses.md#api-composition

`model` calls only `src/internal/primitives/declareEnvironmentModel.ts`, which adds `type: "object"` to the input. Anchors, walkable space, supports and prop facts reach the compiler as stated. `src/executable/cases/layoutModel.test.ts` checks one compiled model shared by equal sources, an authored anchor carried by its placement, a stated space turned and shifted, a leaning frame reported, a tilted deck through a turn and undo, and a non-unit anchor rotation named by its path. The catalog case varies `anchors`, `space`, `grounds`, `prop`, `minimumViewingDistance` and `ways`.

Missing proof: the required `model` is never replaced by a different supplied model in a controlled pair, so its effect on the drawn and collision geometry of one unchanged entry is unshown. Owner: Environments tests. Repair: swap the model under one entry and assert the geometry changes while the entry path and anchors keep their identity.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.terrain

## @evidence .agents/skills/contracts/clauses.md#api-composition

`terrain` calls only `src/internal/primitives/declareEnvironmentTerrain.ts`, which adds `type: "terrain"` to the input. It computes no height, grade, clipping or instance. The catalog case varies pads, paths, streams, water, regions, holes, plantings, amenities, borders and hollows through it. `src/executable/cases/movedDeclarations.test.ts` passes a width of -1 through it and draws the rest of the set beside one finding.

Missing proof: the required `depth`, `relief`, `finish` and `tolerance` are not varied through this function, and `width` appears only as a fault with no valid pair. Cause: the catalog varies optional inputs only. Owner: Environments tests. Repair: vary each required field and assert the sampled ground, the face or the refinement it controls.

- satisfied: false

# src/primitives/AutoMovieEnvironmentFeature.ts#AutoMovieEnvironmentFeature.tree

## @evidence .agents/skills/contracts/clauses.md#api-composition

`tree` calls `src/internal/primitives/declareTreeSpecies.ts`, which keeps `id`, `trunk`, `footing`, `weight` and `scale`, spreads the stated sizes, and sets `turn` only when `varied` is given. The plant positions and sizes are left to the compiler. The catalog case varies `footing`, `weight`, `scale` and `varied`.

Defect: the helper calls `demandModel(model, { mount: "base" })` directly. That function is the implementation behind the public primitive `AutoMovieEnvironmentFeature.demand`, so this is a call into another builder's private implementation. It also inherits that function's silent drop: a model that is not a part use gets no `base` demand and no finding. Owner: Environments. Repair: call `AutoMovieEnvironmentFeature.demand({ model, demand: { mount: "base" } })` after that primitive's two defects are repaired.

- satisfied: false
