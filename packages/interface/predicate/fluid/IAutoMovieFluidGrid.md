# src/fluid/IAutoMovieFluidGrid.ts#IAutoMovieFluidGrid

## @evidence contracts/development/common.md#meaningful-documentation

The fields define cell counts, dimensions, axes and a world datum in metres. The cell interval determines both its solver sample and the footprint of its surface quad.

## @evidence contracts/development/design.md#principled-representation

The lattice is regular with separately authored X and Z spacing. Domain admission enforces a positive spacing and bounds the number of cells.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The same lattice locates the solver's cells and the reader's surface corners. It carries no stored vertices or derived surface bounds.
