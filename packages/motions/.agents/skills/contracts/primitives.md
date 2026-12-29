# Motion primitives

## No hidden calculation

Trace the primitive and its helpers to the APIs that declare goals, contacts, timing, paths and constraints.

Mark `satisfied: false` if any step performs a domain calculation locally, such as solving poses, resolving contacts, simulating motion or applying sampled corrections.
