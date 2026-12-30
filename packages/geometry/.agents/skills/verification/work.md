# Count Geometry work

For queries, solves and representations, [measure](../../../../../.agents/skills/optimization/measurement.md) node visits, primitive and basis evaluations, exact predicates, allocations and stored entries.

Separate preparation from subsequent probes. For region contact, compare each pose with a fresh tree and count allocation volume across separated and contacting poses. For chart queries, check that preparation and lookup avoid per-triangle sets and temporary collections for mapping or filtering.

Exercise the [scratch buffer rules](../../../../../.agents/skills/optimization/reuse.md#decide) with nested and successive reads. Read caller-supplied coordinates and limits before using shared working storage. For binary64 conversion, overwrite every byte before reading a word and allow no callback between the write and read.

When comparing sphere gaps, count repeated exact conversions of the same inputs. Reuse the prepared exact values within the comparison. Measure allocations for both admitted and rejected candidates.

Check that no Geometry cache survives the request.
