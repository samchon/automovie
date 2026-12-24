---
name: findings
description: Reports corrections an author can make, causes of failure and verdict strengths.
---

# Findings

Type an operation's value beside its findings, and as `null` only for the case where nothing can be given. In the documentation of a declaration, say what is still produced when something is wrong, and never "refuse".

## Corrections

A finding tells an author what to change: the input path the author can edit, the authored value or measurement, the condition the operation requires and a correction, such as a range with its unit. Add the subject, action occurrence, time and witness point where known.

Tell each finding once, by the operation that found it. Mark it as a warning only when the requested result is still usable. Keep execution counters and store diagnostics separate.

## Causes

- Carry an upstream finding as typed data instead of copying its text. When a statement is left out because another one is, name the other.
- Type a missing input as its own cause, and a solver's termination, such as infeasible, unbounded or stalled, apart from the prose.
- When a required law is [missing](../../../../../.agents/skills/development/foreign-source.md#method), name the unsupported request and the service that owns it. An alternative the author declares for that case belongs in the contract, where the compiler evaluates it.

## Verdicts

Give each verdict strength its own variant: an answer read from samples, a violation with its witness, a proof over the whole interval that the caller asked for, and an undecided query with the reason it stopped. Record whether the verdict read the displayed shape or a proxy.

Keep a valid negative answer apart from a query that could not run. A flight that meets no surface is a miss.
