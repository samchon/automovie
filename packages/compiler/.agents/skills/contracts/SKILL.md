---
name: contracts
description: Defines how a service of the compiler is written and what it must prove about its source.
---

# Compiler contracts

Answer the [clauses](clauses.md) before writing a service, and again after changing anything it reaches.

## Services

A service is the function behind a query that its package installs. Every calculation, selection and check of that package lies in one, exported from its own file in `src/services/`, with every input explicit.

## Statements

Each service and public function has a statement below its package's `predicate/` with one `##` section for each clause. End a section with `- satisfied: true` only when the source it reaches, also in other packages, keeps the whole clause. Otherwise name the broken or unproven part, its place and the repair, and end with `- satisfied: false`.

Repair the source, never the wording. `pnpm evidence` lists every open section but cannot detect a `true` that the source contradicts.
