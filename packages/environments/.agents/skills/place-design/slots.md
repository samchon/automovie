# Slots

A slot names a position for a caller-supplied object. Accept an inline part, a part use or a reference to a registered part. Supply no default object.

Make the slot required if the place needs the object. When the caller leaves an optional slot empty, omit its object and all direct and indirect dependents. Pass unknown references and cycles to the compiler for diagnosis.

## Specify the fit

- Name a mount port when the object needs alignment. Specify each required port, site and control with its applicable direction, surface or unit.
- Give any size limit in metres along the slot's axes.
- Let the caller map each slot role to the object's published name of the same kind. Match unmapped roles by exact name. Never require a product family.
- Fill an opening once. Name the port in the opening and the controls that open it.

Refer to sizes, counts and stops on the supplied object so the caller states each value once. If the contract cannot express the reference, require the value without a default and [report the missing capability](principle.md#when-a-capability-is-missing).

## Preserve a misfit

Keep the supplied object unchanged when it fails a requirement. Require a finding at the slot for each unmet demand. Report any undiagnosed misfit as a missing capability.

Check that the compiler uses the object's own origin when a required mount is missing and preserves its size when it exceeds a bound.
