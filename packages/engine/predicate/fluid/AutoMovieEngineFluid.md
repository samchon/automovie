# src/fluid/AutoMovieEngineFluid.ts#AutoMovieEngineFluid.fluidSurfaceGeometry

## @evidence contracts/development/common.md#meaningful-documentation

The operation takes an admitted domain and a compatible solved state, refuses a foreign domain id, and returns caller-owned mesh attributes, flow and drawn bounds in world coordinates. A dry state retains cell vertices and has empty indices and null bounds.

## @evidence contracts/development/implementation.md#principled-implementation

The same axis stencils and quad corners serve direct and prepared reads. Bed plus depth determines elevation. The clamped neighbor offsets give central differences in the interior and one-sided differences at the edges. A singleton axis contributes zero slope. Two triangles use the original corner order only when all corners are nonsolid and above the dry threshold.

## @evidence contracts/development/implementation.md#efficient-algorithms

The direct read checks the id before preparing the grid. Its axis tables and nonsolid quad list are local to the call. One pass over all cells writes the complete vertex attributes to arrays sized from the cell count. A wetness check at each nonsolid quad decides which triangles to append and which vertices contribute to bounds.

# src/fluid/AutoMovieEngineFluid.ts#AutoMovieEngineFluid.prepareFluidSurfaceGeometry

## @evidence contracts/development/common.md#meaningful-documentation

The operation binds one admitted domain for repeated reads. The domain must stay unchanged while the reader exists. Each matching solved state supplies the heights, flow and triangles for its own step, in any order. Every result owns its arrays and bounds. A foreign domain id throws.

## @evidence contracts/development/implementation.md#principled-implementation

Centre positions, UVs, finite-difference stencils and nonsolid quad corners depend only on the fixed domain. Holding them at preparation preserves the direct projection's arithmetic, row-major order and edge stencils. The reader checks the id and uses the selected state's depth and face velocities through the same projector as the direct call.

## @evidence contracts/development/implementation.md#efficient-algorithms

One axis record per row or column and four indices per nonsolid quad are retained with the borrowed bed until the reader is released. Preparation evaluates static grid coordinates and solid flags once. Each read computes elevations, normals and staggered-face averages. It allocates each vertex attribute at its full length and writes each component at its row-major cell offset. It appends wet triangle indices as they become known and measures their bounds. It stores no sampled state or output.

# src/fluid/AutoMovieEngineFluid.ts#AutoMovieEngineFluid.sampleFluidSpray

## @evidence contracts/development/common.md#meaningful-documentation

The direct operation takes an admitted domain and a same-id solved state. It samples world-space particles on the state's domain clock and refuses a foreign state id. Camera distance is in metres, defaults to zero and thins particles before applying each emitter cap.

## @evidence contracts/development/implementation.md#principled-implementation

Cell depth contributes to current nozzle height. Birth index determines age and the three salted jitter samples. The sampler starts at the last stride multiple in the rounded live window, walks backward to keep the freshest survivors and appends each emitter's particles in ascending index order. It preserves emitter declaration order.

## @evidence contracts/development/implementation.md#efficient-algorithms

The domain-id guard precedes emitter work. Each emitter's fixed data is computed just before its particles are sampled. The direct call retains no prepared array, state or prior output. The admitted cap bounds the temporary list and the surviving stride indices bound particle evaluations.

# src/fluid/AutoMovieEngineFluid.ts#AutoMovieEngineFluid.prepareFluidSpray

## @evidence contracts/development/common.md#meaningful-documentation

The reader binds an admitted domain whose inputs remain unchanged. Each same-id solved state supplies the current depth and time. The optional distance is in metres and defaults to zero. A foreign id throws and each read returns its own particles.

## @evidence contracts/development/implementation.md#principled-implementation

Row-major cell, horizontal nozzle position, world bed height, axis components divided by their original norm and half-gravity depend only on the fixed domain. The reader uses the same emitter projection as the direct operation. It adds the selected depth to the prepared world bed height, preserving the addition order. Time and distance still determine the live window, jitter indices, stride and cap on each read.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation walks the declared emitters once and retains one fixed nozzle and launch record per emitter until the reader is released. Reads do one bounded walk of the emitters and the stride-selected live indices. They read current depth and apply the particle law without rebuilding the cell, bed position or axis components. The reader retains no state or particle arrays between reads.
