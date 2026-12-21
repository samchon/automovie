# Incremental queries

Reuse a result only while its meaning survives the edit. Share it across occurrences under [demand](../../../../../.agents/skills/optimization/work.md#demand).

## What counts as an input

Track the choices that determined which values were read. A search can depend on membership, order and ties. Adding a nearer support can invalidate the chosen support even when the old one stays fixed.

Once an earlier decision changes, its previous downstream reads may no longer apply. Establish the new dependencies before publishing the result. A change in dependencies can leave the answer unchanged.

## What counts as a change

Distinguish the revision that verified a result from the revision that changed it. Keep the earlier change revision under [change an input](../../../../../.agents/skills/optimization/reuse.md#change-an-input).

Retention may change cost only. Account for shared storage once and preserve the evidence live readers need after eviction. A restored value needs the same justification as a value computed in the current session.
