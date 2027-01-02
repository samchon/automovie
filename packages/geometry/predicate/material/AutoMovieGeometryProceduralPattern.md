# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.fractal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`fractal` delegates to `src/internal/procedural-material/createProceduralFractal.ts#createProceduralFractal`, returning a plain `IFractal` node with optional axis stretch in feature units. It constructs data for any admitted fractal props and performs no physical calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the authored pattern node data is produced.
- Shape construction: No geometric shape is constructed; the node records octave, stretch and seed parameters.
- Spatial queries: No spatial query is performed at construction time.
- Coupling: Stretch representation is built through the same node builder for both stretched and isotropic noise.
- Numerical decisions: Input numeric fields are carried into the node without tessellation or tolerance decisions.
- Approximation: Construction introduces no approximation; sampling happens later in the pattern evaluator.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call returns fresh plain data with no retained state or hidden cache; equal props produce equal nodes.

- satisfied: true

# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.joints

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`joints` delegates to `src/internal/procedural-material/createProceduralJoints.ts#createProceduralJoints`, building a masonry/scale pattern from nearest-cell distance and an authored noise share. It handles every joint props input and computes no geometry or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the pattern node description is produced.
- Shape construction: No geometric shape is constructed.
- Spatial queries: No spatial query is performed until sampling.
- Coupling: The cell term and noise share are assembled into one admitted node so sampling sees one pattern.
- Numerical decisions: The share is passed through in its stated `[0, 1]` domain without rounding.
- Approximation: Construction adds no approximation beyond later pattern sampling.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The builder allocates only its returned node and keeps no cache; repeated equal props yield identical data.

- satisfied: true

# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.rings

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`rings` delegates to `src/internal/procedural-material/createProceduralRings.ts#createProceduralRings`, building a ring-and-noise pattern around an authored axis with amplitude and wander in ring spacings. It serves every admitted rings props input and computes no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ring pattern node is constructed.
- Shape construction: No geometric shape is constructed at this stage.
- Spatial queries: No spatial query is performed until sampling.
- Coupling: Ring axis, amplitude and wander are kept together in one node for consistent later evaluation.
- Numerical decisions: Numeric domains are preserved without tolerance or rounding at construction.
- Approximation: No approximation is introduced during node construction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The builder retains no state and returns fresh node data each call; repeated equal props agree.

- satisfied: true

# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.weave

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`weave` delegates to `src/internal/procedural-material/createProceduralWeave.ts#createProceduralWeave`, building a plain weave of warp and weft threads with jitter from a stream layer. It handles every admitted weave props input and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the weave pattern node is produced.
- Shape construction: No shape is constructed; warp and weft frames are derived later by the sampler from the axis and normal rule.
- Spatial queries: No spatial query is performed at construction.
- Coupling: Axis, jitter and layer seed are held in one node so sampling derives both thread streams consistently.
- Numerical decisions: Jitter is preserved in its stated `[0, 1]` range; the layer word is passed unchanged.
- Approximation: Construction introduces no approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The builder returns fresh plain data without caching; equal arguments produce equal nodes.

- satisfied: true
