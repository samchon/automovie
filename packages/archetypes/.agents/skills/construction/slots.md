# Supplied parts

For each replaceable part in a template or production assembly, accept an inline part declaration, a part use or a reference to a registered part-model. Wrap an imported model with `AutoMovieArchetypePart.supplied` to publish its ports.

## Define the slot

Set `slot.demand.mount` when the supplied part must align with the slot. List required ports, sites and controls with any constraints on port direction, surface kind and control unit.

State `slot.demand.maxSize` in meters along each bounded axis of the receiving slot's frame.

As the caller, map each role in `slot.names` to the supplied part's public name of the same kind. Require exact name matches for unmapped roles.

Require a part for every indispensable slot. Leave an optional slot empty when omitted and let the compiler omit its dependents.

## Preserve the supplied part

Refer to the supplied part's size, count, mass and rolling radius through its public declarations. Drop the dimensions, mass and sites of the replaced part.

If the parent cannot reference a required measure, [request a public reference](principle.md#missing-capabilities). Never assume a default, copy the measure or ask the caller to repeat it on the parent.

Keep a part that fails a demand alongside the finding at its slot. Expect a part missing a required mount to stand at its own origin and an oversized part to keep its size.
