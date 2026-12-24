---
name: findings
description: Reports corrections an author can make, causes of failure and verdict strengths.
---

# Findings

An operation returns its value and its findings together. Type its value as the nearest one it can give, and as `null` only for the case where nothing can be given.

## Corrections

A finding tells an author what to change. Give it the input path the author can edit, the authored value or measurement, the condition the operation requires, the reason the value missed it and a correction. Add the film location when the producer knows the subject, action occurrence, time or witness point.

When the producer can compute what would work, give it in the author's terms: a numeric range with its unit and open ends, or the alternatives the author can enter. An empty list of alternatives states that none exists.

Tell each finding once, by the operation that found it. Mark it as a warning only when the result keeps the request, and as an error when the value beside it departs from the request or is missing.

Return all independent findings in the [static error order](../../../../../.agents/skills/development/convention.md#static-errors), and leave out only the part that a finding makes unreadable. Preserve their occurrence and current source location on repeated reads. Keep execution counters and store diagnostics separate from authored events and findings.

## Causes

When an operation fails because of an upstream finding, carry that finding as typed data instead of copying its text into the reason. When an action fails through a declared hard dependency on another action, name that other action, so the author repairs that one.

Type a missing input as its own cause, naming the input the author must supply. Type a solver's termination, such as infeasible, unbounded or stalled, apart from the prose.

When a required law lacks [evidence](../../../../../.agents/skills/development/foreign-source.md#evidence), the finding names the unsupported request and the compiler service that owns it. Represent an alternative the author declares for that case in the contract and let the compiler evaluate it.

## Verdicts

Give each verdict strength its own variant: a proof over the whole interval, a sampled violation with its witness and an undecided query with the reason it stopped. Type an undecided verdict as `IAutoMovieCompilerUndecided`. Record whether the verdict read the displayed shape or a proxy.

Keep a valid negative answer apart from a query that could not run. A flight that meets no surface is a miss.
