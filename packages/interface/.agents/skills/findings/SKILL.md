---
name: findings
description: Reports corrections an author can make, causes of failure, solve proofs and verdict strengths.
---

# Findings

Type each operation's value alongside its findings. Allow `null` only when no value is possible. In declaration documentation, say what is still produced on error and never say "refuse".

## Corrections

Give the author the editable input path, authored value or measurement, required condition and a correction, such as a range with its unit. Include the subject, action occurrence, time and witness point when known.

Report each finding once, from the operation that detected it. Mark a warning only if the requested result remains usable. Keep execution counters and store diagnostics separate.

## Causes

- Carry upstream findings as typed data without copying their text. If omitting one statement causes another omission, name the first statement.
- Type missing input as a distinct cause. Type solver termination separately from prose, distinguishing outcomes such as infeasible, unbounded or stalled.
- When a required law is [missing](../../../../../.agents/skills/development/foreign-source.md#method), name the unsupported request and the service that owns it. An alternative the author declares for that case belongs in the contract, where the compiler evaluates it.

## Verdicts

Give each verdict strength its own variant. Record whether it used the displayed shape or a proxy, and carry proofs that hold for the published result so reports do not replay calculations under [demand rules](../../../../../.agents/skills/optimization/work.md#demand).

- A sampled answer
- A violation with its witness
- A proof over the entire requested interval
- An undecided query with the reason it stopped

Keep a valid negative answer apart from a query that could not run. A flight that meets no surface is a miss.
