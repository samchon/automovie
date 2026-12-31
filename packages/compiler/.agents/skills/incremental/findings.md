# Query findings

- Locate a fault in a derived value at the authored node or byte offset that supplied its input.
- Propagate upstream errors, warnings, causes and locations with the [result](../../../../../.agents/skills/development/convention.md#results-and-errors).
- Warn when storage discards damaged or refused rows or bytes.
- If a refused edit retains a declaration, include the admission error in every answer that reads it from a [snapshot](snapshots.md) recording that refusal.
