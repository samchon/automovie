---
name: compiler
description: Plans motion across calls, effects and edits.
---

# Motion compiler

Declare expensive work before running it. If a template fits two poses before asking the compiler to choose, neither fit can be skipped.

Use one discriminated tree for primitives, nested calls, choices and repeats across entities. Keep domain equations in the leaves. Split results where a consumer can stop or an edit can preserve earlier work.

## Planning and verification

| Task | Read |
| --- | --- |
| Add a command or bind a nested template | [Declarations and dependencies](declarations.md) |
| Select and order work | [Execution order](execution.md) |
| Share calculations or settle an edit | [Reuse](reuse.md) |
| Check a transformation | [Plan comparison](../verification/plans.md) |
