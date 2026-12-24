---
name: design
description: Defines compiler query results, failures and prepared readers.
---

# Compiler design

## Return a result

A headless request returns the same applicable findings as the corresponding inspected result.

When a query derives a value from a declaration, keep the [location of the authored node](../../../../interface/.agents/skills/domains/SKILL.md#identity) with it. Report a failure on the derived value as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections) on that node.

## Bind a reader

Bind the prepared result to the inputs it used. A reader retained across an edit keeps its original meaning. A new request observes the accepted edit.

## Trace a declaration

| Task | Read |
| --- | --- |
| Trace a model or environment declaration | [Model and environment queries](../../../../geometry/.agents/skills/models/SKILL.md) |
| Construct or prepare a Human model | [Human construction](../../../../human/.agents/skills/construction/SKILL.md) |
| Bind a motion declaration to its execution clock | [Motion compiler](../../../../kinematics/.agents/skills/compiler/SKILL.md) |
| Preserve the shot across edits | [Film composition](../../../../film/.agents/skills/composition/SKILL.md) |
