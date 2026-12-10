# src/production/IAutoMoviePerformedShot.ts#IAutoMoviePerformedShot

## @evidence contracts/development/common.md#meaningful-documentation

Performance returns a compiled shot, action clips and world-space stance runs ordered by node id, or errors from a gate that cannot proceed.

## @evidence contracts/development/design.md#principled-representation

A successful shot and motion map are prepared together. Clip references resolve against that map. Its stance runs can seed the following shot. A failing group exposes its error findings with any advice received.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The renderer receives one shot and the clips referenced by it. Continuity consumers use the stance runs without synthesizing them again.
