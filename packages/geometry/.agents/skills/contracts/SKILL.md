---
name: contracts
description: Defines which geometry functions carry a statement and what a geometry service must prove.
---

# Geometry contracts

Prove each service under the [shared contract](../../../../../.agents/skills/contracts/SKILL.md). A public function that is no service needs no statement of its own, because the statement of each service that reaches it covers it.

In the statement, also show what each clause means in this package:

- [No subject knowledge](../../../../../.agents/skills/contracts/clauses.md#no-subject-knowledge): the operation works for every hierarchy or shape its input can describe. It reads lengths, axes, limits and masses from that input.
- [Promise on unrelated rigs](../../../../../.agents/skills/contracts/clauses.md#promise-on-unrelated-rigs): the tests make the [independent checks](../verification/SKILL.md#independent-correctness) that apply to the operation, such as renamed joints.
