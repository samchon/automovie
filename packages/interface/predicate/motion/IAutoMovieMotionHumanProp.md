# src/motion/IAutoMovieMotionHumanProp.ts#IAutoMovieMotionHumanProp.IIndexedSoftCloth

## @evidence contracts/development/common.md#meaningful-documentation

The indexed domain adds named cyclic boundaries over physical particle indices and an optional transfer of existing cuff anchors on the film clock. The transfer preserves the pin targets to refinement tolerance across the native boundary. Other particles keep the existing soft-domain behavior.

## @evidence contracts/development/design.md#principled-representation

Each rim names one vertex on the oriented physical cycle. The handoff uses the same anchor IDs, particle indices and solver as the entering cloth.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Performance adds display ownership to the shared indexed solver contract. Lattice domains and rigid props carry their own forms.

# src/motion/IAutoMovieMotionHumanProp.ts#IAutoMovieMotionHumanProp.ICuffHandoff

## @evidence contracts/development/common.md#meaningful-documentation

The cue names a film second between the holder's final pose and the wearer's hold. The cuff and anchor IDs select pins with an existing hand binding. The wearer and side select the bone frame that holds their world positions after the seam. The translating mode requires a native seam step, a continuous receiving ankle frame and one direct constant-velocity display through film end. A missing or incompatible anchor, separate grip or unproven receiving display refuses at preparation.

## @evidence contracts/development/design.md#principled-representation

The cuff constrains anchor membership on one directed material boundary, and the destination uses a mapped humanoid foot bone. Preparation retains the displayed hand's exact world target at the seam. The receiving pose and its certified displacement carry that target at the same ankle-local offset. The indexed solver integrates free particles against the authored collider set.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One cue, one cuff, the existing anchor IDs and a receiving foot describe this transfer. An optional motion declares that the receiver translates. The prepared display supplies its velocity and the seam poses supply the targets.
