# src/production/IAutoMovieStagedSet.ts#IAutoMovieStagedSet

## @evidence contracts/development/common.md#meaningful-documentation

The artifact holds the scene placements, persistent mounted actors and any admitted actor support windows. The stage operation owns admission and returns this artifact on its success branch.

## @evidence contracts/development/design.md#principled-representation

A set describes admitted data. `IResult` separates the completed artifact from constraint errors before the performance stage reads it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The shot compiler takes the scene, support and mount bindings directly. Mounts remain separate from flat scene nodes for later posed coupling.
