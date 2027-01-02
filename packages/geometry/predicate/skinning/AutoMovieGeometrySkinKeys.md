# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareModel

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareModel` forwards its arguments to `src/internal/skin-keys/prepareModelSkins.ts#prepareModelSkins`, preparing all skins of a model whose surface changes with rig pose. It covers every admitted model and performs no volume, mass or inertia calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared model skins needed to play solved surfaces are produced.
- Shape construction: Rest surfaces and corrective structures are read from the model; no new solid shape is generated.
- Spatial queries: Skin data is organized by existing parts/joints; no spatial search is run at preparation.
- Coupling: Model parts, joints and deforming attributes are coupled so each prepared skin refers to the same rig coordinates.
- Numerical decisions: Preparation computes no spring/stress integration; numeric values come from the model's existing attributes.
- Approximation: No approximation is introduced during skin preparation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared skins capture rest data once per call and are reused by subsequent pose evaluations; no global cache or mutation of the input model occurs.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.dressModel

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`dressModel` forwards its arguments to `src/internal/skin-keys/dressModelSkins.ts#dressModelSkins`, adding garments a model wears to its skins so each pose settles them on the skin. It serves every admitted garment/model combination and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the model's skins extended with worn garment surfaces are produced.
- Shape construction: Garment meshes and skin contact bindings are attached to existing skins without rebuilding model solids.
- Spatial queries: Garment anchoring uses the model's existing skin/part frames and contact binding regions.
- Coupling: Garments and underlying skins are coupled so each garment pose is driven from the same skin evaluation.
- Numerical decisions: Garment placement inherits skin binary64 transforms; no new mass or volume integral is run.
- Approximation: Garment settling follows the existing skin binding and reported misses without hidden approximations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reuses the model's existing prepared skins and attaches garments per call; no hidden module cache is introduced.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareGarmentFit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareGarmentFit` forwards to `src/internal/skin-keys/prepareGarmentFit.ts#prepareGarmentFit`, preparing pose-time garment placement layers and contact reports for a model, undressed skins and fit. It returns no reader when the rig, wearer mesh or layer set is missing and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the fitted garment reader, layer buffers and retained placement byte accounting are produced.
- Shape construction: Wearer and garment skins are read once; per-pose layers overwrite fresh layer buffers in fit order.
- Spatial queries: Garment contact settlement uses the prepared skin/contact bindings rather than a new global spatial index.
- Coupling: Model, undressed skins and fit are coupled in the reader so addressed layers follow the same pose frame.
- Numerical decisions: Poses and binary64 placements are calculated per read; returned layers are binary32 as documented, and missing layers keep joint/neutral placement.
- Approximation: Contact settlement uses the skin's implicit correction model; unresolved coverage is reported by the read result rather than hidden.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The model and skins are prepared once and reused by every read; `placementBytes` reports retained binary64 storage lazily allocated on first pose, and no global cache is used.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareScaleTargets

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareScaleTargets` forwards to `src/internal/skin-keys/prepareScaleTargets.ts#prepareScaleTargets`, indexing scale outputs once so only the axes of the requested part are applied. It serves every admitted model scale structure and computes no volume or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the indexed scale-target reader for requested parts is prepared.
- Shape construction: No shape is built; existing model scale outputs are indexed by part/axis.
- Spatial queries: No spatial query is performed.
- Coupling: Output axes and part channels are coupled in the prepared index so requested axes match their target names.
- Numerical decisions: Scale values are read from model outputs without retuning.
- Approximation: No approximation is introduced by indexing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The index is built once per preparation and reused across pose reads without rescanning outputs; no module-level cache exists.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.addScaleTargets

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`addScaleTargets` forwards to `src/internal/skin-keys/addSkinScaleTargets.ts#addSkinScaleTargets`, giving skinned parts the morph targets that scale outputs drive. It applies to every admitted skinned model and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the model's skin target declarations augmented by scale targets are produced.
- Shape construction: No new mesh geometry is built; target names are appended to existing skin surfaces.
- Spatial queries: No spatial query is performed.
- Coupling: Part scale outputs and skin target declarations are coupled so a target exists for each driven axis.
- Numerical decisions: Target naming and grouping use exact identifiers with no numeric tolerance.
- Approximation: No approximation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation extends the supplied model description per call without retaining a global cache; existing skin data is reused rather than rebuilt.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.scaleTarget

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`scaleTarget` forwards to `src/internal/skin-keys/skinScaleTarget.ts#skinScaleTarget`, naming the morph target that scales a skinned part along one axis. It handles every admitted part/axis naming input and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the deterministic target name string is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Naming is shared with the target-adding operation so lookups match declarations.
- Numerical decisions: No numerical decision is made.
- Approximation: No approximation is used; identifiers are exact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The naming function is pure and stateless with no retained cache.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareShares

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareShares` forwards to `src/internal/rig-pose/prepareTargetShares.ts#prepareTargetShares`, resolving channel contributions using each individual mesh's target names. It serves every admitted rig/mesh set and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared per-mesh target share readers are produced.
- Shape construction: No shape is built; channel names map to existing mesh target names.
- Spatial queries: No spatial query is performed.
- Coupling: Rig channels and individual mesh target names are coupled so each mesh receives only its own named contributions.
- Numerical decisions: Share combination uses binary64 arithmetic over the model's channel values.
- Approximation: No approximation is introduced beyond reading the stated targets.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Target name maps are prepared once and reused across pose reads; no global cache is retained.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.listShares

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`listShares` forwards to `src/internal/rig-pose/listTargetShares.ts#listTargetShares`, listing what each rig channel adds to a mesh's morph targets. It covers every admitted rig and mesh and computes no mass or geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ordered list of channel-to-target share records is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Channel laws and target names are coupled in one listing so consumers see the same mapping as preparation.
- Numerical decisions: Numeric coefficients are reported as authored; no fitting is performed.
- Approximation: No approximation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads the supplied rig and mesh descriptions directly with no retained cache.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.prepareMiss

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareMiss` forwards to `src/internal/skin-keys/prepareSkinKeyMiss.ts#prepareSkinKeyMiss`, preparing how far a surface lies from the line between two others for skin key selection. It serves every admitted skin surface type and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the miss-measuring function for skin surfaces is prepared.
- Shape construction: No new geometry is constructed; the metric compares supplied surface records.
- Spatial queries: Vertex position differences are measured directly between the supplied surfaces without spatial search.
- Coupling: The miss metric is coupled to the skin surface representation so key selection measures the same vertices it later interpolates.
- Numerical decisions: Differences are measured in the surface's stated error unit in binary64; no tolerance is added here.
- Approximation: The miss value is a measured distance between surfaces; approximation is defined by the skin surface's smoothing, not the metric.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared metric captures reusable constants once per call and keeps no hidden cache.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinKeys.ts#AutoMovieGeometrySkinKeys.describe

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`describe` forwards to `src/internal/plain-content/writePlainBytes.ts#writePlainBytes`, writing plain data into the deterministic byte sequence consumed by content digests. It applies to every admitted plain-content value and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the canonical plain-content bytes for the input are produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Object keys, number spellings and typed-array encodings are coupled by the writer so the same value yields the same bytes.
- Numerical decisions: Number encoding distinguishes plain vs special values exactly with canonical spellings.
- Approximation: No approximation is used; unsupported values follow the writer's documented refusals.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The writer produces fresh bytes per call with no retained state or hidden cache.

- satisfied: true
