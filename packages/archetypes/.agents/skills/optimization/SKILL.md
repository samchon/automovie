---
name: optimization
description: Chooses the simplest representation that can answer a construction query.
---

# Construction optimization

Use one construction law for editing and delivery. Stop at the earliest representation that determines the requested result.

## Choose the representation

Derive a point on a plane directly from its local coordinates. To decide whether it survives a cut, account for every operation that can change the boundary. Neither question requires tessellation if the analytic boundary suffices.

Solve fixed dimensions and geometric constraints before searching. Restrict the search to the remaining degrees of freedom.

## Separate shape from placement

Bind dimensions once to prepare local geometry, pivots and contact frames. For a pose, evaluate only the requested parts and their ancestors. Derive each placement from rest so a previous pose cannot affect the result.

Keep a direct calculation for independent results. Consider a [compiled plan](../compiler/SKILL.md) when several requests share work or edits preserve expensive intermediate results.
