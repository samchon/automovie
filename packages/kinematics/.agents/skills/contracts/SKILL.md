---
name: contracts
description: Defines what every kinematics service must prove about its source.
---

# Kinematics contracts

Answer the [clauses](clauses.md) before writing a [service](../../../../compiler/.agents/skills/contracts/SKILL.md#services-and-facades), and again after changing anything it reaches. Write its [statement](../../../../compiler/.agents/skills/contracts/SKILL.md#statements) below `predicate/`.

Statements cover every exported service function under `src/services/`. Define caller-supplied callback parameters through named type aliases rather than inline interface function fields so evidence obligations attach only to implementations that `@automovie/kinematics` owns.
