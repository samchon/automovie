---
name: contracts
description: Defines what a compiler service must prove beyond the contract all engine services share.
---

# Compiler contracts

Prove each service and public function under the [shared contract](../../../../../.agents/skills/contracts/SKILL.md). In the statement, also show what each clause means in this package:

- [No subject knowledge](../../../../../.agents/skills/contracts/clauses.md#no-subject-knowledge): sessions, the database and dependency tracking treat every query alike, by its declared inputs, recorded reads, result and findings.
- [Promise on unrelated rigs](../../../../../.agents/skills/contracts/clauses.md#promise-on-unrelated-rigs): dependency and reuse rules are tested on the queries that [compiler verification](../verification/SKILL.md) asks for.
