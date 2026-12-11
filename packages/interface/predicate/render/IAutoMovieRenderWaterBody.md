# src/render/IAutoMovieRenderWaterBody.ts#IAutoMovieRenderWaterBody

## @evidence contracts/development/common.md#meaningful-documentation

The type names the owner, stage nodes, simulation and surface material. It explains which estimates are derived from the declared domain and when its surface contributes to the render inventory.

## @evidence contracts/development/design.md#principled-representation

The domain carries the grid extent and solid cells, so the inventory derives its cell count, corner-lattice capacity and maximum two triangles per nonsolid cell. Without a domain, the optional external solver counts describe only recorded work. Listed scene nodes already enter the world inventory under their own identities.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The render inventory consumes the domain already used by the fluid engine and the same material key the film passes to the renderer. Separate counts remain available for a proven external solver that supplies no domain.
