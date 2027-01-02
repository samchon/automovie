---
name: contracts
description: Checks how Environments primitives and templates compose pure place declarations.
---

# Environments contracts

Judge each answer from production source per the [evidence rules](../../../../../config/.agents/skills/tooling/evidence.md).

Check each function in `src/primitives/` and `src/templates/` against [API composition](clauses.md#api-composition). Apply the call restrictions for its own kind of builder. Keep the two sets of answers separate even though they use the same clause.
