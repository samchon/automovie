---
name: incremental
description: Returns query results with their findings, binds prepared readers, tracks the reads of queries and keeps their results across edits.
---

# Incremental queries

## Return a result

Give the value that can still be drawn beside the findings, also when the query fails. A headless request returns the same findings as the corresponding inspected result.

When a query derives a value from a declaration, keep the [location of the authored node](../../../../interface/.agents/skills/domains/SKILL.md#identity) with it. Report a fault of the derived value as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections) on that node.

## Bind a reader

Bind the prepared result to the inputs it used. A reader retained across an edit keeps its original meaning. A new request observes the accepted edit.

## What counts as an input

Track the choices that determined which values were read. A search can depend on membership, order and ties. Adding a nearer support can invalidate the chosen support even when the old one stays fixed.

When an earlier decision changes, establish the new dependencies before publishing the result.

## What counts as a change

Distinguish the revision that verified a result from the revision that changed it. When a recomputed result equals the stored one, keep its earlier change revision, so consumers keep what they derived under [change an input](../../../../../.agents/skills/optimization/reuse.md#change-an-input).

Retention may change cost only. Count shared storage once against the size limit. Keep the data a live reader needs after eviction.
