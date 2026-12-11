# src/fluid/IAutoMovieFluidSurface.ts#IAutoMovieFluidSurface

## @evidence contracts/development/common.md#meaningful-documentation

The surface describes the domain, simulation step, corner geometry, wet bounds and horizontal flow. The attributes specify their units and behavior at unused vertices.

## @evidence contracts/development/design.md#principled-representation

The engine assigns the rendered vertex order and projects each wet nonsolid cell onto its respective four corners. A nullable bounds object expresses the absence of any drawn quad.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The mesh, bounds and flow are the engine outputs the renderer directly uploads and uses to cull the surface. The solved fluid state stays in its owning type.
