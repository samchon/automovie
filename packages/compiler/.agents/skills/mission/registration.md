# Boundaries and registration

Let each owner register its declaration kinds, durability, readers, carrier relations, queries, bodies and products by name.

- Resolve registrations by lookup. Never enumerate them in a switch or closed table.
- Replace built-in kind and reader tables with owner registration. Never extend those tables for new subjects or generators.
- Never use a generator's reader as the default for an unknown kind.
- Install a family's queries and initialize its tables once per session on first use, never on import.
