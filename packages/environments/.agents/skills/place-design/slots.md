# Slots

Name a slot for each position taking a caller-supplied object. Accept an inline part, a part use or a reference to a registered part, supplying no default object.

Make the slot required when the place needs the object. When an optional slot is empty, omit its object and all direct and indirect dependents. Pass unknown references and cycles to the compiler for diagnosis.

## Specify the fit

- Name a mount port when the object needs alignment and specify each required port, site and control with its applicable direction, surface or unit.
- Give any size limit in meters along the slot's axes.
- Let the caller map each slot role to the object's published name of the same kind, matching unmapped roles by exact name. Never require a product family.
- Keep deliberate voids empty. For each opening requiring a fill, name the port, bind exactly one fill, and name the controls for an operable fill.

Declare slot limits in the place and refer to sizes, counts and stops on the supplied object. If the contract cannot express a required reference, [request that capability](principle.md#when-a-capability-is-missing). Never copy those values, assume defaults or ask the caller to repeat them in the place.

## Preserve a misfit

Keep the supplied object unchanged when it fails a requirement, requiring a finding at the slot for each unmet demand. Report any undiagnosed misfit as a missing capability.

Verify that the compiler leaves an object missing a required mount at its own origin and preserves its size when it exceeds a bound.
