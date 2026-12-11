# src/human/IAutoMovieHumanSkinInstanceUpdateResult.ts#IAutoMovieHumanSkinInstanceUpdateResult

## @evidence contracts/development/common.md#meaningful-documentation

The instance exposes its revision in `value` for either branch. A refused update also supplies the errors that left the revision unchanged.

## @evidence contracts/development/design.md#principled-representation

The instance admits pose and expressions before committing the revision. The fallback records the last accepted state.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Callers can test the result and retain a coherent revision without re-reading instance state.

# src/human/IAutoMovieHumanSkinInstanceUpdateResult.ts#IAutoMovieHumanSkinInstanceUpdateResult.IRevision

## @evidence contracts/development/common.md#meaningful-documentation

The revision belongs to the accepted skin instance state.

## @evidence contracts/development/design.md#principled-representation

The owner moves the revision only after an admitted update.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The same simple value is shared by applied and refused updates.
