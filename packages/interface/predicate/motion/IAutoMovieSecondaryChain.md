# src/motion/IAutoMovieSecondaryChain.ts#IAutoMovieSecondaryChain.IProps

## @evidence contracts/development/common.md#meaningful-documentation

The anchor supplies the chain's world transform at a film second. At a display sample, colliders receive that second together with the exact frame used to place the chain. Collider order determines projection order. Preparation bakes the anchor's drive and does not query display colliders.

## @evidence contracts/development/design.md#principled-representation

The collider callback receives the existing world transform selected for the current sample. Collision placement and the chain's displayed base therefore use the same frame even when the caller supplies it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The same callback serves stationary, time-dependent and attachment-dependent colliders. Consumers that have already placed the body can bind colliders to its transform without evaluating the body again.

# src/motion/IAutoMovieSecondaryChain.ts#IAutoMovieSecondaryChain.IPrepared

## @evidence contracts/development/common.md#meaningful-documentation

The caller may pass the already evaluated anchor for the sampled film second. `prepareSecondaryChain` uses that pose directly or calls the declared anchor if it was omitted. The baked drive and displayed repose use film seconds.

## @evidence contracts/development/design.md#principled-representation

The optional pose represents a world transform already available at the exact requested second. Evaluation order and prior reads have no effect on the displayed result when it is the declared anchor at that second.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The prepared reader has one sampling operation whether the consumer already has an anchor or needs the chain to obtain it.
