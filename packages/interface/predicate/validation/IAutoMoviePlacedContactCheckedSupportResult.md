# src/validation/IAutoMoviePlacedContactCheckedSupportResult.ts#IAutoMoviePlacedContactCheckedSupportResult

## @evidence contracts/development/common.md#meaningful-documentation

The result gives the observed point in the support's rigid frame in metres. Gap is the signed local Y offset from the expected anchor, and slip is the distance along the local XZ plane. The violations identify any exceeded limits.

## @evidence contracts/development/design.md#principled-representation

Only the successful support variant carries the local point, gap, slip and findings. Engine checks the frame and limits before projecting the point and rejects infinite measurements before returning this variant. A measured contact can still exceed either limit.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Placed obligations use the gap, slip and findings as contact evidence. Motion trails also record the observed point relative to a moving support. The result exposes the vector that Engine already used for the measurements.
