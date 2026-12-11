# src/fluid/AutoMovieEngineFluid.ts#AutoMovieEngineFluid.fluidSurfaceGeometry

## @evidence contracts/development/common.md#meaningful-documentation

The contract names the matching admitted domain and state, the metre coordinates, the corner averages, outputs and domain-mismatch refusal.

## @evidence contracts/development/implementation.md#principled-implementation

Each wet nonsolid cell emits two upward triangles at its four grid corners. Shared corners average only the samples belonging to drawn quads, following VTK's cell-to-point average. An isolated wet cell uses its own elevation and each dry or solid cell leaves an opening.

## @evidence contracts/development/implementation.md#efficient-algorithms

The direct read prepares the corner lattice and the nonsolid cell addresses once for its state. Each wet cell contributes to four vertices. Bounds scan the corner lattice once and normal accumulation reads each drawn triangle once.

# src/fluid/AutoMovieEngineFluid.ts#AutoMovieEngineFluid.prepareFluidSurfaceGeometry

## @evidence contracts/development/common.md#meaningful-documentation

The admitted domain stays unchanged. The reader takes a matching solved state in any order and returns fresh surface, flow and bounds data.

## @evidence contracts/development/implementation.md#principled-implementation

Each sample uses the same projection as the direct call. The fixed layout belongs to the domain, and the wet cells and elevations belong to the sampled state.

## @evidence contracts/development/implementation.md#efficient-algorithms

The reader computes vertex layout, UVs, nonsolid cell addresses and staggered face addresses once. Sampling reads each nonsolid cell once before projecting the drawn triangles and corner attributes.
