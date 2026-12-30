# Supplied parts

For each replaceable part, accept an inline declaration, a part use or a reference to a registered part. Wrap an imported model with `AutoMovieArchetypePart.supplied` to publish its ports.

## Define the slot

Set `slot.demand.mount` when the supplied part must align with the slot. List the required ports, sites and controls with any constraints on port direction, surface kind and control unit.

State `slot.demand.maxSize` in meters along each bounded axis of the receiving slot's frame.

As the caller, map each role in `slot.names` to the supplied part's public name of the same kind. Require an exact name match for unmapped roles.

Require a part for every indispensable slot. Leave an optional slot empty when omitted. Let the compiler omit its dependents.

## Preserve the supplied part

Refer to the supplied part's size, count, mass and rolling radius through its public declarations. Drop the dimensions, mass and sites of the part it replaces.

Keep each measure on the part that owns it. If the parent cannot reference a required measure, [request a public reference](principle.md#missing-capabilities). Never assume a default, copy the measure or ask the caller to repeat it on the parent.

Keep a part that fails a demand alongside the finding at its slot. Require the compiler to leave a part with a missing required mount at its own origin and preserve an oversized part's size.
