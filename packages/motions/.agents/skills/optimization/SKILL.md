---
name: optimization
description: Solves motion backward from known events and prepares its paths and playback.
---

# Motion optimization

Read the root `optimization` skill first.

## Use the known future

A film fixes its targets, contacts and clocks before playback. Settle each event first and [solve backward from it](solving.md). Leave to playback only what depends on the requested time or a live input.

## Select the work

| Task | Read |
| --- | --- |
| Find the work a requested output needs | [Execution order](../compiler/execution.md) |
| Share or retain a result | [Reuse](../compiler/reuse.md) |
| Solve a pose at an event | [Decisive poses](solving.md) |
| Fit a path between poses and check its interval | [Paths](paths.md) |
| Prepare holds, blends or a simulated response | [Playback](paths.md#prepare-playback) |
| Measure preparation and sampling | [Performance cost](../verification/SKILL.md#measure-the-whole-performance) |

## Prepare by input

| Inputs available | Work to finish once |
| --- | --- |
| Definition | [Compile dependencies and binding stages](../compiler/declarations.md) |
| Rig and geometry | Bind joint axes, reach limits and collision shapes |
| Entry, target and schedule | Solve decisive poses and fit the path |
| Active interval | Select tracks and prepare invariant terms |
| Sample time | Evaluate requested channels and their dependencies |

Reuse a segment lookup only within its validity interval. A direct seek must give the same answer without it.
