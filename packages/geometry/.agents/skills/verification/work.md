# Count Geometry work

For queries, solves and representations, [measure](../../../../../.agents/skills/optimization/measurement.md) node visits, primitive and basis evaluations, exact predicates, allocations and stored entries.

Separate preparation from subsequent probes. Exercise the [scratch buffer rules](../../../../../.agents/skills/optimization/reuse.md#decide) with nested and successive reads. Read caller-supplied coordinates and limits before using shared working storage. For binary64 conversion, overwrite every byte before reading a word and allow no callback between the write and read.

Check that no Geometry cache survives the request.

Feature-specific counts — region contact versus a fresh tree and allocation volume across separated/contacting poses, chart query preparation/lookup avoiding per-triangle sets and temporary mapping collections, and sphere-gap comparison counting repeated exact conversions while reusing prepared exact values for admitted and rejected candidates — are recorded in [the design record](../../../../../.wiki/ci-engine/instruction-moves.md) and owned by the corresponding query tests.
