---
name: incremental
description: Tracks the reads of compiler queries and keeps their results across edits.
---

# Incremental queries

## What counts as an input

Track the choices that determined which values were read. A search can depend on membership, order and ties. Adding a nearer support can invalidate the chosen support even when the old one stays fixed.

When an earlier decision changes, establish the new dependencies before publishing the result.

## What counts as a change

Distinguish the revision that verified a result from the revision that changed it. When a recomputed result equals the stored one, keep its earlier change revision, so consumers keep what they derived under [change an input](../../../../../.agents/skills/optimization/reuse.md#change-an-input).

Retention may change cost only. Count shared storage once against the size limit. Keep the data a live reader needs after eviction.
