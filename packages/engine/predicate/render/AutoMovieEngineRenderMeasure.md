# src/render/AutoMovieEngineRenderMeasure.ts#AutoMovieEngineRenderMeasure.measureRenderSimulation

## @evidence contracts/development/common.md#meaningful-documentation

The operation extends the prior geometry counts with the authored physical drawable budgets and records gaps. Water includes the full corner lattice and worst-case triangles across solved steps.

## @evidence contracts/development/implementation.md#principled-implementation

The water vertex count is the same lattice size the surface projection uses. Each nonsolid cell holds at most two triangles, and a fully solid domain never generates a drawable triangle.

## @evidence contracts/development/implementation.md#efficient-algorithms

Water counts derive directly from the bound domain and its fixed solid mask. The operation needs no solved state, mesh construction or simulation.
