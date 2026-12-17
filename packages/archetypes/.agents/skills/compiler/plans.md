# Construction plans

These rules govern the construction compiler and the plans it receives.

## Declare a result

Declare each result as one [operation](../../../src/internal/model-assembly/IArchetypeOperation.ts). Let a shared base compute it. State every input and every other result it reads.

Compute an edit and a delivery by the same operations.

## Plan a layout

Identify each result by occurrence and role. A part and a contact can share a name.

Compile the layout once for each set of parts and connections. Share its immutable order across instances. Bind dimensions and seeded choices per instance. Reject a pose input used as a layout constant.

Prepare a wearer once for all its section cuts and once for all its contact queries. Query the contacts again as the cloth settles.

## Keep results across edits

Key each measurement by whether it was supplied or drawn. Equal numbers can carry different constraints.

Rebind references after a layout change.

Compare a rebuilt part per consumer. Relocating a solid can preserve the weight used in normalization while changing its contribution to the first moment.

[Check edits and cost](../verification/reuse.md) against fresh construction.
