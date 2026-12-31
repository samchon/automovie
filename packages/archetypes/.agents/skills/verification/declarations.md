# Declaration checks

Trace every number to an input, authored proportion or relation valid across the template. Check helpers and callbacks against the [declaration boundary](../construction/principle.md).

## Vary one input

Change one input at a time through an independent public caller and compare compiled results so ignored choices, lost relations and silent acceptance of impossible inputs fail.

| Change | Expected result |
| --- | --- |
| Increase one value | Only dependent results change |
| Replace a number with an equal named dimension | Joints, controls, sites, solids, mass and findings stay equal |
| Mirror the use | Sites and joints change sides and signs follow the declared pairs |
| Rotate the parent | Each joint axis stays in its port's frame |
| Supply a different size with different internal names | Public names stay fixed and the assembly follows the new size |
| Omit a required port | The finding identifies the supplied part at the slot |
| Remove an optional part | Its mass, limits, sites and controls disappear and independent results remain |

## Repetition and scaling

Distinguish one unkeyed use, empty `copies`, keyed `copies` and repetition along a `course`. Reorder keyed `copies` to verify key stability, and require rejection of simultaneous `copies` and `course`.

Derive bounds on stored declarations and construction work from distinct inputs, keys and required relations before measuring at N and 2N occurrences. Verify each shared definition is stored once plus per-occurrence references, and require zero authoring work exclusive to omitted detail or inactive occurrences.

## Faulty declarations

Compare a faulty declaration with a valid one in a fresh session and on a retained result. Check which values survive and which are absent, and compare errors and warnings separately by kind, path, value and order.

For a failed `parts.stage` or `parts.scene` call, require `value: null` and no live handle, and inspect its `motion` separately.
