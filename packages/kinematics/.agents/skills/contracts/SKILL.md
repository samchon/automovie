---
name: contracts
description: Defines what every kinematics service must prove about its source.
---

# Kinematics contracts

Answer the [clauses](clauses.md) before writing a [service](../../../../compiler/.agents/skills/contracts/SKILL.md#services-and-facades), and again after changing anything it reaches. Write its [statement](../../../../compiler/.agents/skills/contracts/SKILL.md#statements) below `predicate/`.

Include public installers, readers and functions outside `src/services/`. Define caller-supplied callbacks through named type aliases. Exercise each selected method through its consumer. Trace prepared readers, aliases and callable bundles in the [package work](../../../../compiler/.agents/skills/contracts/SKILL.md#package-work).
