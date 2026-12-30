# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareModel

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing pose-dependent deformable skins of a model (`prepareModelSkins`) in [prepareModelSkins.ts](../../src/internal/skin-keys/prepareModelSkins.ts) so corrective, strain, and contact surfaces bake cleanly into playback tracks without duplicating rig setup per pose. Earlier checks passed in [AutoMovieGeometrySkinKeys.test.ts](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts) (earlier result `18/18` key checks on an earlier working tree) across active, idle, and missing-joint skins without caller-specific rules.

[recordSkins](../../../compiler/src/internal/staging-skins/recordSkins.ts), [chooseSkinKeys](../../../kinematics/src/internal/skin-keys/chooseSkinKeys.ts) and [prepareModelSkinDrawing](../../../render/src/internal/skeletal-pose/prepareModelSkinDrawing.ts) reach [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts). It checks required joints, carriers and fold parents before scale expansion. The prior binding supplies rest frames for an unchanged rig. Changed surface inputs reenter [listSkinReach](../../src/internal/skin-keys/listSkinReach.ts) and [carryFittedContact](../../src/internal/implicit-surface/carryFittedContact.ts) keeps the original fitted frame for compatible topology. [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys skip idle meshes and empty dressing, sharing scale targets across solves](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L56) counts position and output reads for idle or lost skins and compares repeated size edits with a new solve. Changed parents, normals and contact carriers still need cross-package coverage.

[prepareRigPoser](../../src/internal/rig-pose/prepareRigPoser.ts) consumes [prepareNumberedRig](../../src/internal/rig-pose/numberRig.ts), [settleRigValues](../../src/internal/rig-pose/settleRigValues.ts) and [inspectRigPose](../../src/internal/rig-pose/inspectRigPose.ts). [prepareJointValues](../../src/internal/rig-pose/prepareJointValues.ts) uses the follower order of [prepareRigFollowing](../../src/internal/rig-pose/prepareRigFollowing.ts). [prepareWholeRig](../../src/internal/rig-pose/prepareWholeRig.ts) propagates link frames. Compare repeated followers, unresolved readings and frame order against a fresh rig.

[readRigLaws](../../src/internal/rig-reading/readRigLaws.ts) also feeds [admitRig](../../../kinematics/src/internal/staging-reading/admitRig.ts). [boundCoordinates](../../../kinematics/src/internal/rig-asking/boundCoordinates.ts) consumes [boundsOf](../../src/internal/rig-room/boundsOf.ts). [boundRows](../../src/internal/rig-room/boundRows.ts) compresses complete cycles and uses [rigRowTurn](../../src/internal/rig-room/readRows.ts) for the two partial cycles. [roomOf](../../src/internal/rig-room/roomOf.ts) shares the knot search between both limits. [boundTwoLinkAxisReach](../../src/internal/rig-room/boundTwoLinkAxisReach.ts) intersects closed ranges before subtracting ordered open holes. Separate rig controls remain due for extreme endpoints, both slopes at knots, common hole endpoints and nearest feasible shifts. These upstream range decisions are outside the skin solve assertions.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareModelSkins.ts`; skips idle meshes and missing-joint skins with `positionsRead === 0` and `outputsRead === 0` while reporting missing-joint part IDs in `lost` (`AutoMovieGeometrySkinKeys.test.ts`).
- Shape construction: Reviewed and applied; adds required scale morph targets once per active skinned part (`outputsRead <= 2`) without mutating source meshes.
- Spatial queries: Reviewed and applied; shares `prepareImplicitRegionIndex` / skinning bindings across active skins where applicable.
- Coupling: Reviewed and applied; separates model-level skin preparation from key-selection algorithms (`AutoMovieGeometryMotionKeys`).
- Numerical decisions: Reviewed and applied; matches fresh `prepareModel(model).solve(rest)` output across repeated solves and `size = 1, 2, 1` edits (`AutoMovieGeometrySkinKeys.test.ts`).
- Approximation: Reviewed and applied; playback tracks approximate solved contact and corrective surfaces within declared skin tolerances.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches in [prepareModelSkins.ts](../../src/internal/skin-keys/prepareModelSkins.ts). Earlier checks passed in `AutoMovieGeometrySkinKeys.test.ts` (earlier result `18/18`): skips idle/absent meshes (`positionsRead === 0`, `outputsRead === 0`), passes prior prepared state explicitly (`prepareModel(model, before)`) across `size = 1, 2, 1` edit and undo with `outputsRead <= 2`, reuses prepared evaluators across repeated `solve(rest)` probes, and matches fresh `prepareModel(model).solve(rest)` identically.

- satisfied: false

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.dressModel

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns attaching worn garments to a prepared model's skins (`dressModelSkins`) in [dressModelSkins.ts](../../src/internal/skin-keys/dressModelSkins.ts) so each baked pose settles worn garments onto the deformed skin surface without caller-specific rules. Exercised publicly for empty-layer fast-path identity return in [AutoMovieGeometrySkinKeys.test.ts](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts) (earlier result `18/18`) and transitively via garment/skin suites in CI (`6354/6354`).

[dressModelSkins](../../src/internal/skin-keys/dressModelSkins.ts) extends [solveSkinTracks](../../src/internal/skin-keys/solveSkinTracks.ts) with ordered garment passes. The wearer's [prepared weight reader](../../src/internal/skin-keys/IModelSkin.ts) supplies one weight vector to both the surface solve and the garment placement. Without a corrective body solver, [addSkinScaleTargets](../../src/internal/skin-keys/addSkinScaleTargets.ts) applies the scale destinations to the bare skin before the garment samples it. Shading uses the linked bones of the same solve. [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys settle a non-empty garment with one wearer solve per pose through edits and undo](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L148) counts wearer solves and checks body-before-garment order and displacement after undo. [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys skip idle meshes and empty dressing, sharing scale targets across solves](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L56) covers the empty branch. Multiple dependent layers, single evaluation of driven factors and scale-only wearers still need comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `dressModelSkins.ts` and `prepareModelSkins.ts`; returns the base `IModel` unchanged with `partsRead === 0` when `layers` is empty, and for non-empty garments reuses the unrounded wearer surface within each pose (`solves === i` and `updates === i` across `16` poses, eliminating the prior duplicate wearer solve; earlier result `44/44`).
- Shape construction: Reviewed and applied; pairs garment layers (`layer.patch`) with the underlying wearer skin (`body`) preserving exact output part ordering (`["body", "layer.patch"]`) and shift vectors (`[0, 0, lift, ...]`).
- Spatial queries: Reviewed and applied; inherits garment-to-skin proximity and contact queries with one wearer solve and one settle per pose.
- Coupling: Reviewed and applied; keeps bare-body skin preparation decoupled from optional garment dressing without mutating `base.skins` (`base.skins.length === 1`).
- Numerical decisions: Reviewed and applied; previously verified exact settled garment shifts across `lift = 0.125, 0.25, 0.125` matching fresh `dress(prepareModel(model), lift)` identically (`AutoMovieGeometrySkinKeys.test.ts`).
- Approximation: Reviewed and applied; inherits `SIZE_SHARE` and cloth-finishing tolerances.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`dressModelSkins.ts`, `prepareModelSkins.ts`). Earlier checks passed in `AutoMovieGeometrySkinKeys.test.ts` (earlier result `44/44`): returns `base` unchanged with `partsRead === 0` when `layers` is empty, and for non-empty garments retains `dressed.poser === base.poser` and `dressed.skins[0] === wearer` (`0` wearer rebuilds at dressing, `solves === 0`), runs `1` wearer solve + `1` garment settle per pose across `16` poses without duplicating the wearer solve, preserves `base.skins.length === 1`, and matches fresh `dress(prepareModel(model), lift)` identically across edit and undo (`lift = 0.125, 0.25, 0.125`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.addScaleTargets

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns adding per-axis scale morph targets to a skinned part (`addSkinScaleTargets`) in [addSkinScaleTargets.ts](../../src/internal/skin-keys/addSkinScaleTargets.ts) so model output scale channels deform skinned parts uniformly through standard morph targets without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinKeys.test.ts](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts) (earlier result `18/18`).

[addSkinScaleTargets](../../src/internal/skin-keys/addSkinScaleTargets.ts) skips attached and unskinned parts and delegates eligible axes to [withScaleTargets](../../src/internal/skin-keys/withScaleTargets.ts). [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys skip idle meshes and empty dressing, sharing scale targets across solves](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L56) checks the first scaled coordinate and unchanged input through the shared solver path. Direct duplicate-axis and derived-normal cases remain due.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `addSkinScaleTargets.ts`; appends only scale morph targets required by declared scale outputs without mutating the source part (`part.geometry.mesh.targets === undefined`).
- Shape construction: Reviewed and applied; computes exact per-axis linear vertex deltas in one pass over rest vertices (`target.positions[3] === size` across `size = 1, 2, 1` in `AutoMovieGeometrySkinKeys.test.ts`).
- Spatial queries: Reviewed and inapplicable; linear vertex delta construction.
- Coupling: Reviewed and applied; names targets canonically via `scaleTarget`.
- Numerical decisions: Reviewed and applied; verified exact rest-position deltas and canonical target naming across edit and restore (`size = 1, 2, 1`).
- Approximation: Reviewed and inapplicable; exact linear scale morph deltas.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (firsthand source audit of `addSkinScaleTargets.ts`). Preserves source mesh immutability (`part.geometry.mesh.targets === undefined`), shares canonical `scaleTarget` naming with `prepareModel`, and matches fresh output across `size = 1, 2, 1` edit and restore (`AutoMovieGeometrySkinKeys.test.ts`, earlier result `18/18`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.scaleTarget

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns canonical naming of per-axis scale morph targets on a skinned part in [skinScaleTarget.ts](../../src/internal/skin-keys/skinScaleTarget.ts) so `addScaleTargets`, `listShares`, and runtime morph-weight readers agree on one target name without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinKeys.test.ts](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts) (earlier result `18/18`).

[skinScaleTarget](../../src/internal/skin-keys/skinScaleTarget.ts) supplies the name to [withScaleTargets](../../src/internal/skin-keys/withScaleTargets.ts) and [prepareTargetShares](../../src/internal/rig-pose/prepareTargetShares.ts). [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys skip idle meshes and empty dressing, sharing scale targets across solves](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L56) would expose a disconnected scale target through the solved coordinate. A direct naming case for each axis remains due.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; pure string formatter with zero geometry work, previously verified in `AutoMovieGeometrySkinKeys.test.ts`.
- Shape construction: Reviewed and inapplicable; identifier formatter.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and inapplicable; string formatting.
- Approximation: Reviewed and inapplicable; exact naming rule.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless constant-time string helper building no spatial, loft, winding, or skin index, with zero global, `WeakMap`, input-attached, or argument-passed caches (`skinScaleTarget.ts`, previously verified directly in `AutoMovieGeometrySkinKeys.test.ts`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.listShares

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns listing each rig channel's contribution shares to a mesh's morph targets (`listTargetShares`) in [listTargetShares.ts](../../src/internal/rig-pose/listTargetShares.ts) so skinning, key baking, and corrective evaluators share one rig-to-morph mapping without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinKeys.test.ts](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts) (earlier result `18/18`).

[listTargetShares](../../src/internal/rig-pose/listTargetShares.ts) delegates the dictionary to [prepareTargetShares](../../src/internal/rig-pose/prepareTargetShares.ts). [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys group each output once, retaining order and exact-case priority](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L24) counts output reads and checks declaration order, exact spelling and an empty dictionary. Prepared and standalone dictionaries still need comparison after a spelling edit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `listTargetShares.ts`; groups outputs in one pass over `outputs` (`reads === count` for `count = 8, 16`, down from `88` reads before fix, and `reads === 0` when `names` is empty) without evaluating vertex positions (`AutoMovieGeometrySkinKeys.test.ts`).
- Shape construction: Reviewed and inapplicable; rig metadata extraction.
- Spatial queries: Reviewed and inapplicable; hash-grouped table lookup.
- Coupling: Reviewed and applied; decouples rig channel wiring from mesh deformation loops.
- Numerical decisions: Reviewed and applied; verifies exact insertion order, exact-case priority (`Mix`, `mix`, `MIX`), and signed-zero/edited factor propagation (`factor = 0, 2, -0`).
- Approximation: Reviewed and inapplicable; exact channel-share table.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`listTargetShares.ts`). Builds no spatial, loft, winding, or skin index; indexes outputs once per call (`reads === count` across `count = 8, 16`, `0` reads on empty target list) and preserves exact parity across factor edit and restore (`0, 2, -0`, `AutoMovieGeometrySkinKeys.test.ts`, earlier result `18/18`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareMiss

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified. [prepareSkinKeyMiss](../../src/internal/skin-keys/prepareSkinKeyMiss.ts) now visits the reach when any of the three samples supplies correctives. An empty sample contributes zero. Compare the three asymmetric empty cases with a dense blend, followed by a contact-only probe to detect stale scratch values.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing the distance metric measuring how far a solved skin surface lies from the linear blend between two neighbouring key surfaces in [prepareSkinKeyMiss.ts](../../src/internal/skin-keys/prepareSkinKeyMiss.ts), driving adaptive motion-key selection without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinKeys.test.ts](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts) (earlier result `18/18`) across scales `1e-200`, `1`, and `1e200`.

[chooseSkinKeys](../../../kinematics/src/internal/skin-keys/chooseSkinKeys.ts) consumes [prepareSkinKeyMiss](../../src/internal/skin-keys/prepareSkinKeyMiss.ts). [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys measure only reached displacements across the limit and clear earlier corrections](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L111) probes reached displacements and compares ratios 0.5, 1, 2 and 0.5, detecting a stale correction or a changed limit decision. The consumer's selected keys remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareSkinKeyMiss.ts`; scans only reached displaced vertices (`probes === 5` across `count = 8, 16`, independent of total vertex count `count`) and clears earlier sparse contact offsets cleanly (`AutoMovieGeometrySkinKeys.test.ts`).
- Shape construction: Reviewed and inapplicable; surface-to-blend error metric.
- Spatial queries: Reviewed and inapplicable; sparse displaced-vertex error scan.
- Coupling: Reviewed and applied; couples per-vertex limits directly to key-selection ratios.
- Numerical decisions: Reviewed and applied; previously verified exact threshold ratios (`0.5, 1, 2, 0.5`) and raw displacement fallback across scales `1e-200`, `1`, and `1e200` without overflow or underflow (`AutoMovieGeometrySkinKeys.test.ts`).
- Approximation: Reviewed and applied; measures exact linear-interpolation deviation against solved surface displacements.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`prepareSkinKeyMiss.ts`). Prepares metric scratch/limits once (`1` build when new or invalidated) and reuses it across repeated probes (`ratio = 0.5, 1, 2, 0.5` with `0` rebuilds and `probes === 5` across `count = 8, 16`), clearing sparse offsets between calls with exact fresh parity (`AutoMovieGeometrySkinKeys.test.ts`, earlier result `18/18`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.describe

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns serializing plain skin-key metadata into deterministic canonical bytes (`writePlainBytes`) in [writePlainBytes.ts](../../src/internal/plain-content/writePlainBytes.ts) for cache-key digests without caller-specific rules. Earlier checks passed in [AutoMovieGeometrySkinKeys.test.ts](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts) (earlier result `18/18`).

[writePlainBytes](../../src/internal/plain-content/writePlainBytes.ts) emits ordered bytes. [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys describe distinct text and visit each field once through edits](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L134) compares changed and restored text, UTF-8 and field reads across repeated descriptions. The production digest path still needs execution with the current encoder.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `writePlainBytes.ts`; visits each input field exactly once per serialization (`reads === 3 * count` across 3 calls for `count = 128, 256`) and writes directly into canonical bytes without an intermediate JSON string (`AutoMovieGeometrySkinKeys.test.ts`).
- Shape construction: Reviewed and inapplicable; deterministic binary serialization.
- Spatial queries: Reviewed and inapplicable; linear structural traversal.
- Coupling: Reviewed and applied cleanly.
- Numerical decisions: Reviewed and applied; encodes distinct byte sequences for lone surrogate `U+D800` vs replacement character `U+FFFD` and matches standard UTF-8 on astral characters (`U+1F680`), previously verified in `AutoMovieGeometrySkinKeys.test.ts`.
- Approximation: Reviewed and inapplicable; exact deterministic serialization.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches (`writePlainBytes.ts`). Builds no spatial, loft, winding, or skin index, reads each field once per call (`reads === 3 * count` for `count = 128, 256`), and preserves exact byte parity across edit and undo (`\ud800 -> \ufffd -> \ud800`, `AutoMovieGeometrySkinKeys.test.ts`, earlier result `18/18`).

- satisfied: false

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareScaleTargets

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareScaleTargets](../../src/internal/skin-keys/addSkinScaleTargets.ts) groups scale axes by part for [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts) and [buildModelTemplate](../../../render/src/internal/scene-assembly/buildModelTemplate.ts). [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys skip idle meshes and empty dressing, sharing scale targets across solves](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L56) checks skipped outputs, source isolation and the first scaled coordinate. A direct multi-part call with repeated axes is still needed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Index scale destinations once. Only a requested unattached skinned mesh with matching axes needs target buffers.
- Shape construction: [withScaleTargets](../../src/internal/skin-keys/withScaleTargets.ts) appends one target for each distinct axis in first declaration order. Existing targets survive.
- Spatial queries: Axis projection reads the corresponding packed coordinate. No proximity or containment query enters this operation.
- Coupling: [skinScaleTarget](../../src/internal/skin-keys/skinScaleTarget.ts) supplies the same name to the target writer and channel reader.
- Numerical decisions: The positive rest coordinate and negative normal component are stored in Float32 arrays. Missing normals are derived from the original faces. Check both paths against explicit axis vectors.
- Approximation: Position change is linear in scale relative to unity. The normal target is first order. Finite scale changes need comparison with the drawn normal tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned closure owns its axis sets. It reads the supplied part on each call and retains no posed mesh. Rebuild the grouping for changed outputs. The model and Render paths still need output-read counts across multiple parts, an edit and undo, plus independent review on the current revision.

- satisfied: false

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareShares

[Public definition](../../src/skinning/AutoMovieGeometrySkinKeys.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareTargetShares](../../src/internal/rig-pose/prepareTargetShares.ts) indexes channel numbers and explicit outputs for [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts) and [prepareRigOutputs](../../../render/src/internal/skeletal-pose/prepareRigOutputs.ts). [src/skinning/AutoMovieGeometrySkinKeys.test.ts#skin keys group each output once, retaining order and exact-case priority](../../src/skinning/AutoMovieGeometrySkinKeys.test.ts#L24) checks order, exact spelling and output reads through the standalone adapter. The prepared public entry still needs a multi-dictionary control.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Group explicit morph and scale contributions once. Only unstated channels participate in the implicit spelling lookup.
- Shape construction: Shares describe the channels of a target. No vertex positions or transformed mesh are needed.
- Spatial queries: Direct targets use exact keys. A second map groups unstated channels by lower-case spelling with an exact-name set for the current dictionary.
- Coupling: [prepareSharedWeights](../../src/internal/rig-pose/prepareSharedWeights.ts) assigns weight slots from the ordered target shares. Two dictionaries can resolve the same target name differently.
- Numerical decisions: Explicit factors keep declaration order. An implicit channel adds one only where its exact spelling is present or the dictionary lacks that spelling entirely. Compare mixed-case duplicates against independent scans.
- Approximation: The operation returns the declared factors and integer channel indices. It performs no blending or thresholding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The binding owns the channel and output maps. Each new dictionary resolves spelling independently and receives fresh share records. Compare dictionaries in alternating order and after an output edit with separate bindings. Render slot selection and current source-read counts await execution and independent review.

- satisfied: false
