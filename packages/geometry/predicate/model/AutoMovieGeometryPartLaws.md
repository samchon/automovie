# src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.bind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bind` delegates through `modelResult` to `src/internal/part-laws/bindPartLaws.ts#bindPartLaws`, solving after draw selection and before binding child dimensions while consuming equations and returning the bound use, values, units and choices. It serves every admitted part-use bind input and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the solved binding record and ordered findings are produced.
- Shape construction: No shape is constructed; declared dimension equations and unit conversions are resolved.
- Spatial queries: No spatial query is performed.
- Coupling: Dimensions, units, choices and child equations are coupled in one binding pass so dependent values resolve consistently.
- Numerical decisions: Equation solving uses binary64 arithmetic and exact unit factors; unknown or conflicting quantities become ordered findings.
- Approximation: No geometric approximation is introduced; equations are solved as authored.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call creates request-local binding state through `modelResult` and retains no cache; inputs are not mutated.

- satisfied: true

# src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.relations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`relations` delegates through `modelResult` to `src/internal/part-laws/checkPartRelations.ts#checkPartRelations`, checking declared poses or model joint samples and retaining violated relations. It handles every compiled part model and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the relation products and findings are produced.
- Shape construction: No new shape; poses and solids from the compiled model are evaluated at declared/sampled joint states.
- Spatial queries: Relations query the model's own posed frames and geometry for the declared samples, without unrelated branches.
- Coupling: Joint samples, law poses and relation checks are coupled so findings correspond to the evaluated configurations.
- Numerical decisions: Checks use binary64 geometry and tolerance from the compiled laws; invalid relation declarations are reported.
- Approximation: Checks evaluate the declared poses or sampled states as the request states; no additional sampling beyond that contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Compiled tables are read directly per call through the shared model result wrapper with no hidden cache.

- satisfied: true

# src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.fits

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`fits` delegates through `modelResult` to `src/internal/part-laws/checkPartFits.ts#checkPartFits`, resolving contact depths at rest and checking overlap at joint samples. It serves every compiled part model and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only fit records and findings are produced.
- Shape construction: No new models or meshes are built; existing solids/surfaces are queried at rest and sampled poses.
- Spatial queries: Contact depths use the prepared pair contact queries of the compiled solids at rest and joint samples.
- Coupling: Joint samples and solid poses are coupled in the fit checks so reported depths use the same posed geometry.
- Numerical decisions: Signed depths and overlap checks use binary64 geometry with declared sampling/tolerances.
- Approximation: Joint-space checks sample the model's joint states as defined by the fit contract; no further approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The compiled model's solids and readers are reused during the checks without global caching of fit results across calls.

- satisfied: true

# src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.frictions

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`frictions` delegates through `modelResult` to `src/internal/part-laws/partFrictions.ts#partFrictions`, reading measured friction pairs keyed by resolved part id. It applies to every compiled part model and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the friction product table and findings are produced.
- Shape construction: No shape is constructed; measured friction declarations and surface assignments are read.
- Spatial queries: No spatial query is performed.
- Coupling: Resolved part ids and surface materials are coupled so each friction pair keys the correct parts.
- Numerical decisions: Friction coefficients are carried from measured declarations without tolerance merging.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reads compiled tables per call with no retained cache.

- satisfied: true

# src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.beams

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`beams` delegates through `modelResult` to `src/internal/part-laws/partBeams.ts#partBeams`, reading wind-loaded beams in SI units. It handles every compiled model with beam laws and computes only the requested beam products, not general mass/inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only beam products and findings are produced from declared beam laws.
- Shape construction: No shape is constructed; section dimensions and stiffness values are read from the compiled model's part laws.
- Spatial queries: No spatial query is performed beyond the beam section integration intrinsic to the beam product.
- Coupling: Part geometry, material laws and beam parameters are coupled so beam products match the compiled model.
- Numerical decisions: SI unit arithmetic uses binary64 factors and refuses invalid spans/materials with ordered findings.
- Approximation: Beam laws evaluate the declared cross-section model; no hidden fitting beyond the authored beam formulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Compiled law data is read directly per call with no module-level cache.

- satisfied: true

# src/model/AutoMovieGeometryPartLaws.ts#AutoMovieGeometryPartLaws.acoustic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`acoustic` delegates through `modelResult` to `src/internal/part-laws/partAcoustic.ts#partAcoustic`, reading the root occurrence's acoustic impact class or substance record. It serves every compiled model with an acoustic declaration and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the acoustic product record and findings are produced.
- Shape construction: No shape is constructed; declared acoustic class or substance is resolved against shared material records.
- Spatial queries: No spatial query is performed.
- Coupling: Root occurrence declaration and common material definitions are coupled so the acoustic result identifies the authored class/substance.
- Numerical decisions: Material densities or coefficients are carried as declared with validation findings; no integration is performed here.
- Approximation: No approximation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The compiled declaration is read per call without retained cache.

- satisfied: true
