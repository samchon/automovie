# Slots

Name a slot for each position that takes a caller-supplied object. Accept an inline part, a part use or a reference to a registered part. Supply no default object.

Make the slot required if the place needs the object. When the caller leaves an optional slot empty, omit its object and all direct and indirect dependents. Pass unknown references and cycles to the compiler for diagnosis.

## Specify the fit

- Name a mount port when the object needs alignment. Specify each required port, site and control with its applicable direction, surface or unit.
- Give any size limit in metres along the slot's axes.
- Let the caller map each slot role to the object's published name of the same kind. Match unmapped roles by exact name. Never require a product family.
- Keep deliberate voids empty. For each opening requiring a fill, name the port and bind exactly one fill. Name the controls for an operable fill.

Declare the slot's limits in the place. Refer to sizes, counts and stops on the supplied object. If the contract cannot express a required reference, [request that capability](principle.md#when-a-capability-is-missing). Never copy those values, assume defaults or ask the caller to repeat them in the place.

## Preserve a misfit

Keep the supplied object unchanged when it fails a requirement. Require a finding at the slot for each unmet demand. Report any undiagnosed misfit as a missing capability.

Check that the compiler uses the object's own origin when a required mount is missing and preserves its size when it exceeds a bound.
