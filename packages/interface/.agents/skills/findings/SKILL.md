---
name: findings
description: Reports corrections an author can make, causes of failure and verdict strengths.
---

# Findings

An operation returns its value and its findings together. Type its value as the nearest one it can give, and as `null` only for the case where nothing can be given.

## Corrections

A finding tells an author what to change. Give it the input path the author can edit, the authored value or measurement, the condition the operation requires, the reason the value missed it and a correction, such as a range with its unit or the alternatives the author can enter. Add the subject, action occurrence, time and witness point where known.

Tell each finding once, by the operation that found it. Mark it as a warning only when the requested result is still usable. Keep execution counters and store diagnostics separate.

## Causes

Carry an upstream finding as typed data instead of copying its text. When an action fails through a declared hard dependency on another action, name that other action.

Type a missing input as its own cause, and a solver's termination, such as infeasible, unbounded or stalled, apart from the prose. When a required law is [missing](../../../../../.agents/skills/development/foreign-source.md#method), the finding names the unsupported request and the service that owns it. Represent an alternative the author declares for that case in the contract and let the compiler evaluate it.

## Verdicts

Give each verdict strength its own variant: a proof over the whole interval, a sampled violation with its witness and an undecided query with the reason it stopped. Record whether the verdict read the displayed shape or a proxy.

Keep a valid negative answer apart from a query that could not run. A flight that meets no surface is a miss.
