# Supplied parts

For each replaceable part, accept an inline declaration, a part use or a reference to a registered part. Wrap an imported model with `AutoMovieArchetypePart.supplied` to publish its ports.

## Define the slot

Set `slot.demand.mount` when the supplied part must align with the slot. List the required ports, sites and controls with any constraints on port direction, surface kind and control unit.

State `slot.demand.maxSize` in meters along each bounded axis of the receiving slot's frame.

As the caller, map each role in `slot.names` to the supplied part's public name of the same kind. Unmapped roles require an exact name match.

Require a part for every indispensable slot. Leave an optional slot empty when omitted. Let the compiler omit its dependents.

## Preserve the supplied part

Use the part's size, count, mass and rolling radius. Drop the dimensions, mass and sites of the part it replaces.

Never assume a default or restate a measure the part provides. If the parent cannot read a required measure, ask the caller for it and report the [missing capability](principle.md#missing-capabilities).

Keep a part that fails a demand alongside the finding at its slot. A missing required mount leaves it at its own origin. An oversized part keeps its size.
