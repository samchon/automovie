# Reuse

These rules govern the compiler.

## Share a value

Key a motion calculation by its frame ancestry and side as well as its other inputs.

Repeated steps can share a root-relative pose at the same local phase if the endpoints and constraints agree. Keep world contacts and events separate.

## Settle a placement

For placement, retry and settlement, compare entry, support, ownership, timing and targets independently.

A changed partner can invalidate a world transform while leaving the local grip and its joint fit valid. Recompute the transform before the fit.

Bind a trial to its occurrence, entry, placement prefix and clock. Recheck refinements in order against each constraint at the instants it applies to. Reuse a curve only after its interpolated motion passes the current checks. A matching duration alone proves nothing about its path.

When a trial is withdrawn, remove only the records it wrote. Other owners can have accepted results since it began.
