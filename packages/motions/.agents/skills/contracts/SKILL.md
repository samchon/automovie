---
name: contracts
description: Tests the observable promises of motion primitives and templates.
---

# Motion contracts

A primitive keeps the clauses of [Primitives](primitives.md), and a template those of [Templates](templates.md).

## Write a test case

State the promise as required conditions at named moments of the case's declaration, and read from the compiler's report what is met and by how much the rest is missed. The compiler already judges each goal and key, so promise only an independent effect, and compute no expected value in the test.

Ask for the tolerance that the staging states, never for a zero error. Name a particular body only in a case, and pass it as an input.

## State the verdict

In this repository, each public function has a statement below `predicate/` with one `##` section for each clause of its page. End a section with `- satisfied: true` only when the source it reaches keeps the whole clause. Otherwise name the broken or unproven part, its place and the repair, and end with `- satisfied: false`.

Repair the source, never the wording. `pnpm evidence` lists every open section but cannot detect a `true` that the source contradicts.
