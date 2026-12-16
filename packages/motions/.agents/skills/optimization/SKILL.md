---
name: optimization
description: Reduces motion preparation and sampling to the work each result needs.
---

# Motion optimization

## Prepare by input

Partially evaluate each function as inputs arrive. As soon as demand and guards permit, compute what the available fields determine. Capture immutable results and return a function of the remaining inputs. Apply this inside helpers too. A moving prop can have fixed dimensions and a fixed local grip.

| Inputs available | Work to finish once |
| --- | --- |
| Definition | [Compile dependencies and binding stages](../compiler/declarations.md) |
| Rig and geometry | Bind joint axes, reach limits and collision shapes |
| Entry, target and schedule | [Solve decisive poses](solving.md) and [fit the path](paths.md) |
| Active interval | Select tracks and prepare invariant terms |
| Sample time | Evaluate requested channels and their dependencies |

Reuse a segment lookup only within its validity interval. A direct seek must give the same answer without it.

[Measure the full cost](../verification/SKILL.md#measure-the-whole-performance) at unchanged quality.
