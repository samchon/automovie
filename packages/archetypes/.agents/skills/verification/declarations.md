# Declaration checks

Trace every number to an input, authored proportion or relation valid across the family. Check helpers and callbacks against the [declaration boundary](../construction/principle.md).

## Vary one input

Change one input at a time and compare the compiled results. Exercise the public API with an independent caller.

| Change | Expected result |
| --- | --- |
| Increase one value | Only dependent results change |
| Replace a number with an equal named dimension | Joints, controls, sites, solids, mass and findings stay equal |
| Mirror the use | Sites and joints change sides and signs follow the declared pairs |
| Rotate the parent | Each joint axis stays in its port's frame |
| Supply a different size with different internal names | Public names stay fixed and the assembly follows the new size |
| Omit a required port | The finding identifies the supplied part at the slot |
| Remove an optional part | Its mass, limits, sites and controls disappear and independent results remain |

## Faulty declarations

Compare a faulty declaration with a valid one in a fresh session and on a retained result. Check which values survive and which are absent. Compare errors and warnings separately by kind, path, value and order.

A failed `stage` or `scene` returns `value: null` and grants no live handle. Inspect its `motion` separately.
