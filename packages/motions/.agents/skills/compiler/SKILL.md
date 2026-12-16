---
name: compiler
description: Derives an execution plan from the dependencies and observable effects of composed motion.
---

# Motion compiler

## Declare work before doing it

Declare expensive work before running it. If a template fits two poses before asking the compiler to choose, neither fit can be skipped.

Use public commands to expose each operation's inputs, outputs, frame, interval and effects. Keep live observations explicit. Treat an opaque callback as an observation whose hidden dependencies prevent reuse.

## Derive the plan

Use one discriminated tree for primitives, nested calls, choices and repeats. Keep domain equations in the leaves. Split results where a consumer can stop or an edit can preserve earlier work.

Give each occurrence its own bindings and clock. Report independent structural errors across all branches in source order without running templates to discover dependencies.

1. Trace requested results and required effects back to the writes they observe. Drop unused work, including arguments of discarded outputs.
2. Propagate constants and the stage at which each field becomes known through calls. Schedule work when its inputs and demand are known. Defer branch-specific work until selection.
3. Share pure work only when all relevant inputs, frames and lifetimes agree and identity is unobservable. Repeated steps can share a root-relative pose at the same local phase. World contacts and events remain separate.
4. Order producers before consumers. Preserve observable reads, overlapping writes, blends and refusal order. Solve coupled constraints together.

## Reuse across edits

Invalidate forward from changed inputs. Rebuild on demand. Stop propagation along an edge when every observable property of the recomputed pure result is unchanged.

A moving surface changes impact and rebound while leaving launch intact. A miss skips the material read.

Publish only accepted revisions. Keep earlier readers valid after a refusal or a late return from an older call. [Verify reuse](../verification/SKILL.md).
