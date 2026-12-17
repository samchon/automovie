---
name: compiler
description: Plans shared construction work and isolates results across edits.
---

# Construction compiler

Read the root `optimization` skill first. Use shared dependency ordering when connections vary, and direct evaluation for a fixed layout. Keep each family's geometry and physical laws with its producers.

## Plan a layout

Identify each result by occurrence and role. A part and a contact can share a name.

Share the immutable layout order across instances. Bind dimensions and seeded choices per instance. Reject a pose input used as a layout constant.

Prepare a stationary wearer once for all its section cuts and once for all its contact queries. Query the contacts again as the cloth moves.

## Keep results across edits

Key each measurement by whether it was supplied or drawn. Equal numbers can carry different constraints.

Rebind references after a layout change.

Compare a rebuilt part per consumer. Relocating a solid can preserve the weight used in normalization while changing its contribution to the first moment.

[Check edits and cost](../verification/reuse.md) against fresh construction.
